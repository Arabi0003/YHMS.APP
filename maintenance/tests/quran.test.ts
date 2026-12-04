import test from "node:test";
import assert from "node:assert/strict";
import { CANON_AYAH_COUNTS, CANON_TOTAL, verifySurahs } from "../src/lib/quran-canon.ts";

test("canon: 114 surahs totalling 6,236 ayahs; known anchors", () => {
  assert.equal(CANON_AYAH_COUNTS.length, 114);
  assert.equal(CANON_AYAH_COUNTS.reduce((a, b) => a + b, 0), CANON_TOTAL);
  assert.equal(CANON_AYAH_COUNTS[0], 7);     // Al-Fatihah
  assert.equal(CANON_AYAH_COUNTS[1], 286);   // Al-Baqarah
  assert.equal(CANON_AYAH_COUNTS[8], 129);   // At-Tawbah
  assert.equal(CANON_AYAH_COUNTS[113], 6);   // An-Nas
});
const good = () => ({ rows: CANON_AYAH_COUNTS.map((c, i) => ({ number: i + 1, ayah_count: c })),
  totals: Object.fromEntries(CANON_AYAH_COUNTS.map((c, i) => [i + 1, c])) as Record<number, number> });
test("verifySurahs passes a correct dataset", () => {
  const g = good(); const f = verifySurahs(g.rows, g.totals);
  assert.deepEqual(f.map((x) => x.level), ["ok"]);
});
test("verifySurahs detects missing surah, wrong metadata, missing ayah rows", () => {
  const g = good(); g.rows.splice(4, 1); g.rows[10].ayah_count += 1; g.totals[20] -= 1;
  const msgs = verifySurahs(g.rows, g.totals).filter((x) => x.level === "error").map((x) => x.message).join("\n");
  assert.match(msgs, /Expected 114 surahs, found 113/); assert.match(msgs, /Surah 5 is missing/);
  assert.match(msgs, /Surah 12: metadata says/); assert.match(msgs, /Surah 20: 134 ayah rows/); assert.match(msgs, /Total ayah rows 6235/);
});
