// RFC 4226 (HOTP) / RFC 6238 (TOTP) using only node:crypto. Compatible with Google/Microsoft Authenticator
// (SHA-1, 6 digits, 30 s step). No secrets are logged here.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(buf: Uint8Array): string {
  let bits = 0, value = 0, out = "";
  for (const byte of buf) {
    value = (value << 8) | byte; bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(s: string): Buffer {
  const clean = s.replace(/=+$/g, "").replace(/\s+/g, "").toUpperCase();
  let bits = 0, value = 0; const out: number[] = [];
  for (const ch of clean) {
    const i = B32.indexOf(ch);
    if (i < 0) throw new Error("Invalid base32 character");
    value = (value << 5) | i; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}

export function generateTotpSecret(bytes = 20): string {
  return base32Encode(randomBytes(bytes));
}

export function hotp(secret: Buffer, counter: number, digits = 6): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = createHmac("sha1", secret).update(msg).digest();
  const off = h[h.length - 1] & 0xf;
  const code = ((h[off] & 0x7f) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3];
  return String(code % 10 ** digits).padStart(digits, "0");
}

export function totpAt(secretB32: string, timeMs: number, step = 30, digits = 6): string {
  return hotp(base32Decode(secretB32), Math.floor(timeMs / 1000 / step), digits);
}

/** Returns the matched time-step (for replay protection) or null. Accepts +/- `window` steps of clock drift. */
export function verifyTotp(
  secretB32: string, code: string, timeMs = Date.now(), window = 1, step = 30, digits = 6,
): number | null {
  const c = code.replace(/\s+/g, "");
  if (!new RegExp(`^\\d{${digits}}$`).test(c)) return null;
  const secret = base32Decode(secretB32);
  const current = Math.floor(timeMs / 1000 / step);
  let matched: number | null = null;
  for (let w = -window; w <= window; w++) {
    const expected = hotp(secret, current + w, digits);
    // compare every candidate in constant time; keep the match
    if (timingSafeEqual(Buffer.from(expected), Buffer.from(c))) matched = current + w;
  }
  return matched;
}

export function otpauthUri(issuer: string, account: string, secretB32: string): string {
  const label = encodeURIComponent(`${issuer}:${account}`);
  return `otpauth://totp/${label}?secret=${secretB32}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}
