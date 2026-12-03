# YHMS Canonical Digital Qur'an Data Source & License Specification

## 1. Overview
The Yalerima Hifz Management System (YHMS) utilizes a canonical, verified digital Qur'an dataset to ensure 100% accuracy in Qur'anic text, Ayah counts, Surah metadata, structural divisions (Juz, Hizb, Rub'), and page-level mappings.

YHMS strict policy forbids manual typing or unverified hand-editing of Qur'anic text. All Qur'anic text and structural metadata are imported via automated, checksummed scripts from verified repositories.

---

## 2. Source & Dataset Details

| Attribute | Specification / Standard |
|---|---|
| **Text Edition** | Tanzil Uthmani Script (uthmani) |
| **Primary Source** | Tanzil Project (http://tanzil.net) / AlQuran.cloud Verified Uthmani Corpus |
| **Page Mapping Edition** | King Fahd Glorious Qur'an Printing Complex (QPC) Madinah Mushaf (604 Pages) |
| **Mushaf Code** | madinah_qpc_604 |
| **License** | Creative Commons Attribution 3.0 Unported (CC BY 3.0) |
| **Surah Count** | 114 Surahs |
| **Total Ayah Count** | 6,236 Ayahs (Tanzil standard: Basmalah counted as Ayah 1 of Al-Fatihah) |
| **Total Pages** | 604 Pages |
| **Total Juz** | 30 Juz |
| **Total Hizb** | 60 Hizb |
| **Total Rub' (Hizb Quarter)** | 240 Rub' |

---

## 3. Structural Mapping Standard

### 3.1 Rub' / Hizb / Juz Division Formula
- **Juz**: 30 equal canonical parts (Juz 1 to 30)
- **Hizb**: 60 equal canonical parts (Hizb 1 to 60)
- **Rub'**: 240 quarters (Rub' 1 to 240)
  - Hizb = Math.ceil(Rub / 4)
  - Rub = (Hizb - 1) * 4 + QuarterInHizb

### 3.2 Page Boundaries
- Page mappings conform strictly to the 604-page Madinah Mushaf edition.
- Every Ayah is assigned its exact starting page number in the Madinah Mushaf.
- Range calculations determine multi-page spanning automatically without database duplication.

---

## 4. License Compliance & Attribution

This project incorporates Qur'anic text and metadata provided by the Tanzil Project under the Creative Commons Attribution 3.0 License.

**Attribution Notice:**
> "Qur'anic text and metadata sourced from Tanzil.net and verified against standard Uthmani corpora. Copyright (c) Tanzil.net. Licensed under CC BY 3.0."

---

## 5. Automated Verification Gates

The automated import and seeding engine (scripts/seed-quran.mjs) enforces the following validation checks prior to database commitment:

1. **Surah Count Check:** Exactly 114 Surahs present.
2. **Total Ayah Count Check:** Exactly 6,236 Ayahs.
3. **Surah Boundary Check:** Per-surah verse counts match standard counts (e.g., Al-Baqarah = 286, An-Nas = 6).
4. **Structural Completeness Check:**
   - Juz range: Min 1, Max 30, all 30 represented.
   - Hizb range: Min 1, Max 60, all 60 represented.
   - Rub' range: Min 1, Max 240, all 240 represented.
   - Page range: Min 1, Max 604, all 604 represented.
5. **Text Integrity Check:** Non-empty Uthmani script text for every single Ayah with proper diacritics.
6. **UTF-8 Character Check:** No character corruption, replacement characters (\uFFFD), or encoding defects.
7. **Resolution Engine Check:** yhms_quran_resolve_range function correctly resolves single-ayah and multi-page range boundaries.