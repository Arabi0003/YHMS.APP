import surahsData from "@/data/quran-surahs.json";

export interface SurahMeta {
  id: number;
  name_ar: string;
  name_en: string;
  verses: number;
  type: "Meccan" | "Medinan";
}

export const SURAHS: SurahMeta[] = surahsData as SurahMeta[];

export function getSurahById(id: number): SurahMeta | undefined {
  return SURAHS.find((s) => s.id === id);
}

export function formatQuranRef(
  surahNumber?: number | null,
  ayahStart?: number | null,
  ayahEnd?: number | null,
  locale: "en" | "ar" = "en"
): string {
  if (!surahNumber) return "—";
  const surah = getSurahById(surahNumber);
  if (!surah) return `Surah #${surahNumber}`;

  const surahName = locale === "ar" ? `سورة ${surah.name_ar}` : `Surah ${surah.name_en}`;
  if (!ayahStart) return surahName;
  if (!ayahEnd || ayahStart === ayahEnd) return `${surahName} (${locale === "ar" ? "آية" : "Ayah"} ${ayahStart})`;
  return `${surahName} (${locale === "ar" ? "الآيات" : "Ayahs"} ${ayahStart}-${ayahEnd})`;
}