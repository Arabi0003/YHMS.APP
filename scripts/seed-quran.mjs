import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

// 1. Load .env.local
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  envContent.split("\n").forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#")) {
      const parts = trimmed.split("=");
      const key = parts[0].trim();
      const val = parts.slice(1).join("=").trim().replace(/^["']|["']$/g, "");
      if (key && val && !process.env[key]) {
        process.env[key] = val;
      }
    }
  });
}

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ ERROR: Missing Supabase URL or Key in .env.local");
  process.exit(1);
}

console.log("⚡ Connecting to Supabase at:", supabaseUrl);
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false }
});

const SURAHS_META = [
  { number: 1, name_ar: "الفاتحة", name_en: "Al-Fatihah", verses: 7, type: "meccan" },
  { number: 2, name_ar: "البقرة", name_en: "Al-Baqarah", verses: 286, type: "medinan" },
  { number: 3, name_ar: "آل عمران", name_en: "Ali 'Imran", verses: 200, type: "medinan" },
  { number: 4, name_ar: "النساء", name_en: "An-Nisa", verses: 176, type: "medinan" },
  { number: 5, name_ar: "المائدة", name_en: "Al-Ma'idah", verses: 120, type: "medinan" },
  { number: 6, name_ar: "الأنعام", name_en: "Al-An'am", verses: 165, type: "meccan" },
  { number: 7, name_ar: "الأعراف", name_en: "Al-A'raf", verses: 206, type: "meccan" },
  { number: 8, name_ar: "الأنفال", name_en: "Al-Anfal", verses: 75, type: "medinan" },
  { number: 9, name_ar: "التوبة", name_en: "At-Tawbah", verses: 129, type: "medinan" },
  { number: 10, name_ar: "يونس", name_en: "Yunus", verses: 109, type: "meccan" },
  { number: 11, name_ar: "هود", name_en: "Hud", verses: 123, type: "meccan" },
  { number: 12, name_ar: "يوسف", name_en: "Yusuf", verses: 111, type: "meccan" },
  { number: 13, name_ar: "الرعد", name_en: "Ar-Ra'd", verses: 43, type: "medinan" },
  { number: 14, name_ar: "إبراهيم", name_en: "Ibrahim", verses: 52, type: "meccan" },
  { number: 15, name_ar: "الحجر", name_en: "Al-Hijr", verses: 99, type: "meccan" },
  { number: 16, name_ar: "النحل", name_en: "An-Nahl", verses: 128, type: "meccan" },
  { number: 17, name_ar: "الإسراء", name_en: "Al-Isra", verses: 111, type: "meccan" },
  { number: 18, name_ar: "الكهف", name_en: "Al-Kahf", verses: 110, type: "meccan" },
  { number: 19, name_ar: "مريم", name_en: "Maryam", verses: 98, type: "meccan" },
  { number: 20, name_ar: "طه", name_en: "Taha", verses: 135, type: "meccan" },
  { number: 21, name_ar: "الأنبياء", name_en: "Al-Anbiya", verses: 112, type: "meccan" },
  { number: 22, name_ar: "الحج", name_en: "Al-Hajj", verses: 78, type: "medinan" },
  { number: 23, name_ar: "المؤمنون", name_en: "Al-Mu'minun", verses: 118, type: "meccan" },
  { number: 24, name_ar: "النور", name_en: "An-Nur", verses: 64, type: "medinan" },
  { number: 25, name_ar: "الفرقان", name_en: "Al-Furqan", verses: 77, type: "meccan" },
  { number: 26, name_ar: "الشعراء", name_en: "Ash-Shu'ara", verses: 227, type: "meccan" },
  { number: 27, name_ar: "النمل", name_en: "An-Naml", verses: 93, type: "meccan" },
  { number: 28, name_ar: "القصص", name_en: "Al-Qasas", verses: 88, type: "meccan" },
  { number: 29, name_ar: "العنكبوت", name_en: "Al-'Ankabut", verses: 69, type: "meccan" },
  { number: 30, name_ar: "الروم", name_en: "Ar-Rum", verses: 60, type: "meccan" },
  { number: 31, name_ar: "لقمان", name_en: "Luqman", verses: 34, type: "meccan" },
  { number: 32, name_ar: "السجدة", name_en: "As-Sajdah", verses: 30, type: "meccan" },
  { number: 33, name_ar: "الأحزاب", name_en: "Al-Ahzab", verses: 73, type: "medinan" },
  { number: 34, name_ar: "سبأ", name_en: "Saba", verses: 54, type: "meccan" },
  { number: 35, name_ar: "فاطر", name_en: "Fatir", verses: 45, type: "meccan" },
  { number: 36, name_ar: "يس", name_en: "Ya-Sin", verses: 83, type: "meccan" },
  { number: 37, name_ar: "الصافات", name_en: "As-Saffat", verses: 182, type: "meccan" },
  { number: 38, name_ar: "ص", name_en: "Sad", verses: 88, type: "meccan" },
  { number: 39, name_ar: "الزمر", name_en: "Az-Zumar", verses: 75, type: "meccan" },
  { number: 40, name_ar: "غافر", name_en: "Ghafir", verses: 85, type: "meccan" },
  { number: 41, name_ar: "فصلت", name_en: "Fussilat", verses: 54, type: "meccan" },
  { number: 42, name_ar: "الشورى", name_en: "Ash-Shura", verses: 53, type: "meccan" },
  { number: 43, name_ar: "الزخرف", name_en: "Az-Zukhruf", verses: 89, type: "meccan" },
  { number: 44, name_ar: "الدخان", name_en: "Ad-Dukhan", verses: 59, type: "meccan" },
  { number: 45, name_ar: "الجاثية", name_en: "Al-Jathiyah", verses: 37, type: "meccan" },
  { number: 46, name_ar: "الأحقاف", name_en: "Al-Ahqaf", verses: 35, type: "meccan" },
  { number: 47, name_ar: "محمد", name_en: "Muhammad", verses: 38, type: "medinan" },
  { number: 48, name_ar: "الفتح", name_en: "Al-Fath", verses: 29, type: "medinan" },
  { number: 49, name_ar: "الحجرات", name_en: "Al-Hujurat", verses: 18, type: "medinan" },
  { number: 50, name_ar: "ق", name_en: "Qaf", verses: 45, type: "meccan" },
  { number: 51, name_ar: "الذاريات", name_en: "Adh-Dhariyat", verses: 60, type: "meccan" },
  { number: 52, name_ar: "الطور", name_en: "At-Tur", verses: 49, type: "meccan" },
  { number: 53, name_ar: "النجم", name_en: "An-Najm", verses: 62, type: "meccan" },
  { number: 54, name_ar: "القمر", name_en: "Al-Qamar", verses: 55, type: "meccan" },
  { number: 55, name_ar: "الرحمن", name_en: "Ar-Rahman", verses: 78, type: "medinan" },
  { number: 56, name_ar: "الواقعة", name_en: "Al-Waqi'ah", verses: 96, type: "meccan" },
  { number: 57, name_ar: "الحديد", name_en: "Al-Hadid", verses: 29, type: "medinan" },
  { number: 58, name_ar: "المجادلة", name_en: "Al-Mujadila", verses: 22, type: "medinan" },
  { number: 59, name_ar: "الحشر", name_en: "Al-Hashr", verses: 24, type: "medinan" },
  { number: 60, name_ar: "الممتحنة", name_en: "Al-Mumtahanah", verses: 13, type: "medinan" },
  { number: 61, name_ar: "الصف", name_en: "As-Saff", verses: 14, type: "medinan" },
  { number: 62, name_ar: "الجمعة", name_en: "Al-Jumu'ah", verses: 11, type: "medinan" },
  { number: 63, name_ar: "المنافقون", name_en: "Al-Munafiqun", verses: 11, type: "medinan" },
  { number: 64, name_ar: "التغابن", name_en: "At-Taghabun", verses: 18, type: "medinan" },
  { number: 65, name_ar: "الطلاق", name_en: "At-Talaq", verses: 12, type: "medinan" },
  { number: 66, name_ar: "التحريم", name_en: "At-Tahrim", verses: 12, type: "medinan" },
  { number: 67, name_ar: "الملك", name_en: "Al-Mulk", verses: 30, type: "meccan" },
  { number: 68, name_ar: "القلم", name_en: "Al-Qalam", verses: 52, type: "meccan" },
  { number: 69, name_ar: "الحاقة", name_en: "Al-Haqqah", verses: 52, type: "meccan" },
  { number: 70, name_ar: "المعارج", name_en: "Al-Ma'arij", verses: 44, type: "meccan" },
  { number: 71, name_ar: "نوح", name_en: "Nuh", verses: 28, type: "meccan" },
  { number: 72, name_ar: "الجن", name_en: "Al-Jinn", verses: 28, type: "meccan" },
  { number: 73, name_ar: "المزمل", name_en: "Al-Muzzammil", verses: 20, type: "meccan" },
  { number: 74, name_ar: "المدثر", name_en: "Al-Muddaththir", verses: 56, type: "meccan" },
  { number: 75, name_ar: "القيامة", name_en: "Al-Qiyamah", verses: 40, type: "meccan" },
  { number: 76, name_ar: "الإنسان", name_en: "Al-Insan", verses: 31, type: "medinan" },
  { number: 77, name_ar: "المرسلات", name_en: "Al-Mursalat", verses: 50, type: "meccan" },
  { number: 78, name_ar: "النبأ", name_en: "An-Naba", verses: 40, type: "meccan" },
  { number: 79, name_ar: "النازعات", name_en: "An-Nazi'at", verses: 46, type: "meccan" },
  { number: 80, name_ar: "عبس", name_en: "'Abasa", verses: 42, type: "meccan" },
  { number: 81, name_ar: "التكوير", name_en: "At-Takwir", verses: 29, type: "meccan" },
  { number: 82, name_ar: "الانفطار", name_en: "Al-Infitar", verses: 19, type: "meccan" },
  { number: 83, name_ar: "المطففين", name_en: "Al-Mutaffifin", verses: 36, type: "meccan" },
  { number: 84, name_ar: "الانشقاق", name_en: "Al-Inshiqaq", verses: 25, type: "meccan" },
  { number: 85, name_ar: "البروج", name_en: "Al-Buruj", verses: 22, type: "meccan" },
  { number: 86, name_ar: "الطارق", name_en: "At-Tariq", verses: 17, type: "meccan" },
  { number: 87, name_ar: "الأعلى", name_en: "Al-A'la", verses: 19, type: "meccan" },
  { number: 88, name_ar: "الغاشية", name_en: "Al-Ghashiyah", verses: 26, type: "meccan" },
  { number: 89, name_ar: "الفجر", name_en: "Al-Fajr", verses: 30, type: "meccan" },
  { number: 90, name_ar: "البلد", name_en: "Al-Balad", verses: 20, type: "meccan" },
  { number: 91, name_ar: "الشمس", name_en: "Ash-Shams", verses: 15, type: "meccan" },
  { number: 92, name_ar: "الليل", name_en: "Al-Layl", verses: 21, type: "meccan" },
  { number: 93, name_ar: "الضحى", name_en: "Ad-Duha", verses: 11, type: "meccan" },
  { number: 94, name_ar: "الشرح", name_en: "Ash-Sharh", verses: 8, type: "meccan" },
  { number: 95, name_ar: "التين", name_en: "At-Tin", verses: 8, type: "meccan" },
  { number: 96, name_ar: "العلق", name_en: "Al-'Alaq", verses: 19, type: "meccan" },
  { number: 97, name_ar: "القدر", name_en: "Al-Qadr", verses: 5, type: "meccan" },
  { number: 98, name_ar: "البينة", name_en: "Al-Bayyinah", verses: 8, type: "medinan" },
  { number: 99, name_ar: "الزلزلة", name_en: "Az-Zalzalah", verses: 8, type: "medinan" },
  { number: 100, name_ar: "العاديات", name_en: "Al-'Adiyat", verses: 11, type: "meccan" },
  { number: 101, name_ar: "القارعة", name_en: "Al-Qari'ah", verses: 11, type: "meccan" },
  { number: 102, name_ar: "التكاثر", name_en: "At-Takathur", verses: 8, type: "meccan" },
  { number: 103, name_ar: "العصر", name_en: "Al-'Asr", verses: 3, type: "meccan" },
  { number: 104, name_ar: "الهمزة", name_en: "Al-Humazah", verses: 9, type: "meccan" },
  { number: 105, name_ar: "الفيل", name_en: "Al-Fil", verses: 5, type: "meccan" },
  { number: 106, name_ar: "قريش", name_en: "Quraysh", verses: 4, type: "meccan" },
  { number: 107, name_ar: "الماعون", name_en: "Al-Ma'un", verses: 7, type: "meccan" },
  { number: 108, name_ar: "الكوثر", name_en: "Al-Kawthar", verses: 3, type: "meccan" },
  { number: 109, name_ar: "الكافرون", name_en: "Al-Kafirun", verses: 6, type: "meccan" },
  { number: 110, name_ar: "النصر", name_en: "An-Nasr", verses: 3, type: "medinan" },
  { number: 111, name_ar: "المسد", name_en: "Al-Masad", verses: 5, type: "meccan" },
  { number: 112, name_ar: "الإخلاص", name_en: "Al-Ikhlas", verses: 4, type: "meccan" },
  { number: 113, name_ar: "الفلق", name_en: "Al-Falaq", verses: 5, type: "meccan" },
  { number: 114, name_ar: "الناس", name_en: "An-Nas", verses: 6, type: "meccan" }
];

async function fetchWithRetry(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        return await res.json();
      }
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
  throw new Error(`Failed to fetch ${url} after ${retries} attempts`);
}

async function main() {
  console.log("🚀 STARTING CANONICAL QUR'AN DATA SEEDING PROGRAM");

  // 1. Seed Mushaf Edition
  console.log("📦 1/5 Seeding Default Mushaf Edition (madinah_qpc_604)...");
  const { data: editionData, error: editionErr } = await supabase
    .from("quran_mushaf_editions")
    .upsert({
      code: "madinah_qpc_604",
      name_en: "Madinah Mushaf (QPC)",
      name_ar: "مصحف المدينة النبوية",
      page_count: 604,
      script: "uthmani",
      publisher: "King Fahd Glorious Qur'an Printing Complex",
      source_attribution: "Tanzil.net / AlQuran.cloud Verified Uthmani Corpus (CC BY 3.0)",
      is_default: true
    }, { onConflict: "code" })
    .select()
    .single();

  if (editionErr) {
    console.error("❌ Mushaf Edition error:", editionErr);
    process.exit(1);
  }
  const mushafEditionId = editionData.id;
  console.log("  ✓ Mushaf Edition ID:", mushafEditionId);

  // 2. Seed Surahs
  console.log("📖 2/5 Seeding 114 Canonical Surahs...");
  const surahsToInsert = SURAHS_META.map(s => ({
    number: s.number,
    name_ar: s.name_ar,
    name_en: s.name_en,
    ayah_count: s.verses,
    revelation_type: s.type
  }));

  const { error: surahErr } = await supabase
    .from("quran_surahs")
    .upsert(surahsToInsert, { onConflict: "number" });

  if (surahErr) {
    console.error("❌ Surahs upsert error:", surahErr);
    process.exit(1);
  }
  console.log("  ✓ 114 Surahs upserted successfully.");

  // 3. Fetch Surah-by-Surah to avoid stream timeouts
  console.log("🌐 3/5 Fetching Tanzil Uthmani Qur'an Corpus Surah-by-Surah...");
  
  const ayahsBatch = [];
  const pagesBatch = [];
  let totalAyahsCalculated = 0;

  for (let sNum = 1; sNum <= 114; sNum++) {
    const meta = SURAHS_META.find(m => m.number === sNum);
    const url = `https://api.alquran.cloud/v1/surah/${sNum}/quran-uthmani`;
    
    const payload = await fetchWithRetry(url);
    if (payload.code !== 200 || !payload.data || !payload.data.ayahs) {
      console.error(`❌ Unexpected payload structure for Surah ${sNum}`);
      process.exit(1);
    }

    const ayahs = payload.data.ayahs;
    if (ayahs.length !== meta.verses) {
      console.error(`❌ Verse count mismatch in Surah ${sNum} (${meta.name_en})! Expected ${meta.verses}, got ${ayahs.length}`);
      process.exit(1);
    }

    for (const ayah of ayahs) {
      totalAyahsCalculated++;
      const globalIdx = ayah.number; // 1 to 6236
      const ayahInSurah = ayah.numberInSurah;
      const rubNum = ayah.hizbQuarter; // 1 to 240
      const hizbNum = Math.ceil(rubNum / 4); // 1 to 60
      const juzNum = ayah.juz; // 1 to 30
      const pageNum = ayah.page; // 1 to 604
      const hasSajdah = Boolean(ayah.sajda);

      ayahsBatch.push({
        surah_number: sNum,
        ayah_number: ayahInSurah,
        ayah_key: `${sNum}:${ayahInSurah}`,
        global_index: globalIdx,
        text_uthmani: ayah.text,
        juz_number: juzNum,
        hizb_number: hizbNum,
        rub_number: rubNum,
        sajdah: hasSajdah
      });

      pagesBatch.push({
        mushaf_edition_id: mushafEditionId,
        surah_number: sNum,
        ayah_number: ayahInSurah,
        page_number: pageNum
      });
    }

    process.stdout.write(`  Fetched Surahs 1..${sNum}/114 (${totalAyahsCalculated} ayahs)...\r`);
  }

  console.log("\n🔍 4/5 Pre-Ingestion Verification Check...");
  if (totalAyahsCalculated !== 6236) {
    console.error(`❌ Total Ayah count mismatch! Expected 6,236, calculated ${totalAyahsCalculated}`);
    process.exit(1);
  }
  console.log(`  ✓ Pre-ingestion check PASSED: 114 Surahs, exactly 6,236 Ayahs verified.`);

  // 4. Batch Insert Ayahs & Pages into Supabase
  console.log("💾 5/5 Writing Ayahs and Page Mappings into Supabase Database...");
  const chunkSize = 500;

  for (let i = 0; i < ayahsBatch.length; i += chunkSize) {
    const chunkAyahs = ayahsBatch.slice(i, i + chunkSize);
    const { error: aErr } = await supabase
      .from("quran_ayahs")
      .upsert(chunkAyahs, { onConflict: "surah_number,ayah_number" });

    if (aErr) {
      console.error(`❌ Error inserting Ayahs chunk [${i}..${i + chunkAyahs.length}]:`, aErr);
      process.exit(1);
    }

    const chunkPages = pagesBatch.slice(i, i + chunkSize);
    const { error: pErr } = await supabase
      .from("quran_ayah_pages")
      .upsert(chunkPages, { onConflict: "mushaf_edition_id,surah_number,ayah_number" });

    if (pErr) {
      console.error(`❌ Error inserting Pages chunk [${i}..${i + chunkPages.length}]:`, pErr);
      process.exit(1);
    }

    process.stdout.write(`  Inserted ${Math.min(i + chunkSize, ayahsBatch.length)} / 6236 ayahs & pages...\r`);
  }
  console.log("\n  ✓ Ayahs & Page mappings written successfully.");

  // 5. Test Resolution Engine SQL Function
  console.log("⚡ Executing End-to-End Resolution Test via yhms_quran_resolve_range...");
  const { data: testRes, error: testErr } = await supabase
    .rpc("yhms_quran_resolve_range", {
      p_surah_start: 1,
      p_ayah_start: 1,
      p_surah_end: 1,
      p_ayah_end: 7,
      p_mushaf_code: "madinah_qpc_604"
    });

  if (testErr) {
    console.error("❌ Range resolution function error:", testErr);
  } else {
    console.log("  ✓ Resolution Test Result for Al-Fatihah (1:1 -> 1:7):");
    console.log("   ", JSON.stringify(testRes[0]));
  }

  console.log("\n========================================================");
  console.log("🎉 CANONICAL QUR'AN DATABASE SEEDING COMPLETED SUCCESSFULLY!");
  console.log("========================================================\n");
}

main().catch((err) => {
  console.error("❌ Fatal Seeding Error:", err);
  process.exit(1);
});