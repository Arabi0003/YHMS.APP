// Canonical ayah count per surah (Hafs 'an 'Asim, Madinah mushaf numbering). Used ONLY to VERIFY the database,
// never to modify Qur'an text. Verified by tests: 114 entries, total 6,236.
export const CANON_AYAH_COUNTS: readonly number[] = [
  7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,
  112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,
  54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,
  14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,
  29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,
  11,8,3,9,5,4,7,3,6,3,5,4,5,6,
];
export const CANON_TOTAL = 6236;

export type SurahRow = { number: number; ayah_count: number };
export type Finding = { level: "ok" | "error"; message: string };

/** Pure comparison of database rows against the canon. */
export function verifySurahs(rows: SurahRow[], ayahTotals: Record<number, number>): Finding[] {
  const out: Finding[] = [];
  if (rows.length !== 114) out.push({ level: "error", message: `Expected 114 surahs, found ${rows.length}.` });
  const byNum = new Map(rows.map((r) => [r.number, r]));
  for (let n = 1; n <= 114; n++) {
    const canon = CANON_AYAH_COUNTS[n - 1], row = byNum.get(n);
    if (!row) { out.push({ level: "error", message: `Surah ${n} is missing.` }); continue; }
    if (row.ayah_count !== canon) out.push({ level: "error", message: `Surah ${n}: metadata says ${row.ayah_count} ayahs, canon is ${canon}.` });
    const have = ayahTotals[n] ?? 0;
    if (have !== canon) out.push({ level: "error", message: `Surah ${n}: ${have} ayah rows stored, canon is ${canon}.` });
  }
  const total = Object.values(ayahTotals).reduce((a, b) => a + b, 0);
  if (total !== CANON_TOTAL) out.push({ level: "error", message: `Total ayah rows ${total}, canon is ${CANON_TOTAL}.` });
  if (!out.length) out.push({ level: "ok", message: "All 114 surahs and 6,236 ayahs match the canonical structure." });
  return out;
}
