import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { base32Decode, base32Encode, hotp, totpAt, verifyTotp, otpauthUri, generateTotpSecret } from "../src/lib/totp.ts";
import {
  hashPassword, verifyPassword, passwordPolicyError, encryptSecret, decryptSecret,
  generateRecoveryCodes, hashRecoveryCode, normalizeRecoveryCode, randomToken, sha256Hex,
} from "../src/lib/crypto.ts";

// RFC 6238 Appendix B (SHA-1, secret "12345678901234567890", 8 digits)
const RFC_SECRET = base32Encode(Buffer.from("12345678901234567890"));
test("TOTP matches RFC 6238 test vectors", () => {
  const v: [number, string][] = [[59, "94287082"], [1111111109, "07081804"], [1111111111, "14050471"],
    [1234567890, "89005924"], [2000000000, "69279037"], [20000000000, "65353130"]];
  for (const [t, code] of v) assert.equal(totpAt(RFC_SECRET, t * 1000, 30, 8), code, `t=${t}`);
});
test("HOTP matches RFC 4226 vectors", () => {
  const s = Buffer.from("12345678901234567890");
  const exp = ["755224", "287082", "359152", "969429", "338314", "254676", "287922", "162583", "399871", "520489"];
  exp.forEach((e, i) => assert.equal(hotp(s, i), e));
});
test("base32 round-trips", () => {
  for (let i = 0; i < 50; i++) { const b = randomBytes(1 + i); assert.deepEqual(base32Decode(base32Encode(b)), b); }
  assert.throws(() => base32Decode("not*valid"));
});
test("verifyTotp: accepts current and +/-1 step, rejects others, returns step", () => {
  const sec = generateTotpSecret(); const now = 1_700_000_000_000;
  const step = Math.floor(now / 30000);
  assert.equal(verifyTotp(sec, totpAt(sec, now), now), step);
  assert.equal(verifyTotp(sec, totpAt(sec, now - 30000), now), step - 1);
  assert.equal(verifyTotp(sec, totpAt(sec, now + 30000), now), step + 1);
  assert.equal(verifyTotp(sec, totpAt(sec, now - 90000), now), null);
  assert.equal(verifyTotp(sec, "12345", now), null);
  assert.equal(verifyTotp(sec, "abcdef", now), null);
});
test("otpauth URI has the fields authenticator apps need", () => {
  const u = otpauthUri("HIFZ-MAINTENANCE", "owner@example.com", "JBSWY3DPEHPK3PXP");
  assert.match(u, /^otpauth:\/\/totp\/HIFZ-MAINTENANCE%3Aowner%40example\.com\?secret=JBSWY3DPEHPK3PXP&issuer=HIFZ-MAINTENANCE/);
  assert.match(u, /digits=6&period=30/);
});

test("password hashing: verify ok, wrong fails, salts differ", async () => {
  const h1 = await hashPassword("Correct-Horse-9Battery"); const h2 = await hashPassword("Correct-Horse-9Battery");
  assert.notEqual(h1, h2);
  assert.ok(await verifyPassword("Correct-Horse-9Battery", h1));
  assert.ok(!(await verifyPassword("correct-horse-9battery", h1)));
  assert.ok(!(await verifyPassword("x", "garbage")));
  assert.ok(!h1.includes("Correct-Horse"));
});
test("password policy", () => {
  assert.ok(passwordPolicyError("short1A"));
  assert.ok(passwordPolicyError("alllowercase1234"));
  assert.equal(passwordPolicyError("GoodPassw0rdHere"), null);
});
test("AES-GCM secret encryption: round-trip, tamper and wrong key detected", () => {
  const k = randomBytes(32), secret = "JBSWY3DPEHPK3PXP";
  const blob = encryptSecret(secret, k);
  assert.ok(!blob.includes(secret));
  assert.equal(decryptSecret(blob, k), secret);
  assert.notEqual(encryptSecret(secret, k), blob);
  const parts = blob.split("."); parts[3] = Buffer.from("tampered").toString("base64");
  assert.throws(() => decryptSecret(parts.join("."), k));
  assert.throws(() => decryptSecret(blob, randomBytes(32)));
});
test("recovery codes: 10 unique, hash is normalised and not reversible text", () => {
  const codes = generateRecoveryCodes();
  assert.equal(codes.length, 10); assert.equal(new Set(codes).size, 10);
  for (const c of codes) assert.match(c, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
  assert.equal(hashRecoveryCode(codes[0]), hashRecoveryCode(codes[0].toLowerCase().replace("-", " ")));
  assert.notEqual(hashRecoveryCode(codes[0]), hashRecoveryCode(codes[1]));
  assert.equal(normalizeRecoveryCode("ab-cd 12"), "ABCD12");
});
test("tokens are long, unique, and hashing is deterministic", () => {
  assert.notEqual(randomToken(), randomToken()); assert.ok(randomToken().length >= 43);
  assert.equal(sha256Hex("a"), sha256Hex("a"));
});
