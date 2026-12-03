import SURAHS_JSON from "@/data/quran-surahs.json";

export interface SurahMeta {
  id: number;
  number: number;
  name_ar: string;
  name_en: string;
  verses: number;
  type: "Meccan" | "Medinan" | "meccan" | "medinan";
}

export interface QuranRangeResolution {
  surah_start: number;
  ayah_start: number;
  surah_end: number;
  ayah_end: number;
  page_start: number | null;
  page_end: number | null;
  juz_start: number | null;
  juz_end: number | null;
  hizb_start: number | null;
  hizb_end: number | null;
  rub_start: number | null;
  rub_end: number | null;
  total_ayahs: number;
  is_valid: boolean;
  error_message: string | null;
}

export interface QuranAyah {
  surah_number: number;
  ayah_number: number;
  ayah_key: string;
  global_index: number;
  text_uthmani: string;
  juz_number: number;
  hizb_number: number;
  rub_number: number;
  sajdah: boolean;
}

// 114 Canonical Surahs list
export const CANONICAL_SURAHS: SurahMeta[] = (SURAHS_JSON as any[]).map((s) => ({
  id: s.id || s.number,
  number: s.number || s.id,
  name_ar: s.name_ar,
  name_en: s.name_en,
  verses: s.verses,
  type: s.type
}));

/**
  * Find Surah metadata by number (1-114)
  */
export function getSurahMeta(surahNumber: number): SurahMeta | undefined {
  return CANONICAL_SURAHS.find((s) => s.number === surahNumber);
}

/**
  * Format a Qur'an reference range in English or Arabic
  */
export function formatQuranReference(
  surahStart?: number | null,
  ayahStart?: number | null,
  surahEnd?: number | null,
  ayahEnd?: number | null,
  locale: "en" | "ar" = "en"
): string {
  if (!surahStart) return "—";

  const startSurah = getSurahMeta(surahStart);
  if (!startSurah) return `${locale === "ar" ? "سورة" : "Surah"} #${surahStart}`;

  // Single Surah reference
  if (!surahEnd || surahStart === surahEnd) {
    const surahName = locale === "ar" ? `سورة ${startSurah.name_ar}` : `Surah ${startSurah.name_en}`;
    if (!ayahStart) return surahName;
    if (!ayahEnd || ayahStart === ayahEnd) {
      return `${surahName} (${locale === "ar" ? "آية" : "Ayah"} ${ayahStart})`;
    }
    return `${surahName} (${locale === "ar" ? "الآيات" : "Ayahs"} ${ayahStart}-${ayahEnd})`;
  }

  // Cross-Surah reference
  const endSurah = getSurahMeta(surahEnd);
  const endName = endSurah ? (locale === "ar" ? endSurah.name_ar : endSurah.name_en) : `#${surahEnd}`;

  if (locale === "ar") {
    return `من سورة ${startSurah.name_ar} (${ayahStart || 1}) إلى سورة ${endName} (${ayahEnd || "النهاية"})`;
  }
  return `From Surah ${startSurah.name_en} (${ayahStart || 1}) to Surah ${endName} (${ayahEnd || "End"})`;
}

/**
  * Convert Western numbers to Arabic Indic numerals
  */
export function toArabicNumerals(num: number | string): string {
  const arabicDigits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  return String(num).replace(/\d/g, (digit) => arabicDigits[parseInt(digit, 10)]);
}

/**
  * Quick query search parser (e.g., "36:1-83", "Al-Baqarah", "2:255", "البقرة")
  */
export function parseQuranQuery(query: string): {
  surahStart?: number;
  ayahStart?: number;
  surahEnd?: number;
  ayahEnd?: number;
} | null {
  const trimmed = query.trim();
  if (!trimmed) return null;

  // Pattern 1: "36:1-83" or "2:255"
  const refMatch = trimmed.match(/^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/);
  if (refMatch) {
    const s = parseInt(refMatch[1], 10);
    const aStart = parseInt(refMatch[2], 10);
    const aEnd = refMatch[3] ? parseInt(refMatch[3], 10) : aStart;
    if (s >= 1 && s <= 114) {
      return { surahStart: s, ayahStart: aStart, surahEnd: s, ayahEnd: aEnd };
    }
  }

  // Pattern 2: Search by Surah Name
  const lower = trimmed.toLowerCase();
  const found = CANONICAL_SURAHS.find(
    (s) =>
      s.name_en.toLowerCase().includes(lower) ||
      s.name_ar.includes(trimmed) ||
      s.number.toString() === trimmed
  );

  if (found) {
    return {
      surahStart: found.number,
      ayahStart: 1,
      surahEnd: found.number,
      ayahEnd: found.verses
    };
  }

  return null;
}