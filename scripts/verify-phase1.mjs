import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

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

const supabase = createClient(supabaseUrl, supabaseKey);

async function verify() {
  console.log("==================================================");
  console.log("🔍 PHASE 1 INTEGRITY VERIFICATION SUITE");
  console.log("==================================================");

  // 1. Check Mushaf Edition
  const { data: editions, error: edErr } = await supabase.from("quran_mushaf_editions").select("*");
  console.log(`1. Mushaf Editions: ${editions?.length || 0} record(s) ${edErr ? "❌ Error: " + edErr.message : "✓"}`);

  // 2. Check Surahs Count
  const { count: surahCount, error: sErr } = await supabase.from("quran_surahs").select("*", { count: "exact", head: true });
  console.log(`2. Surahs Count: ${surahCount} / 114 expected ${surahCount === 114 ? "✓ PASS" : "❌ FAIL"}`);

  // 3. Check Ayahs Count
  const { count: ayahCount, error: aErr } = await supabase.from("quran_ayahs").select("*", { count: "exact", head: true });
  console.log(`3. Ayahs Count: ${ayahCount} / 6236 expected ${ayahCount === 6236 ? "✓ PASS" : "❌ FAIL"}`);

  // 4. Check Page Mappings Count
  const { count: pageCount, error: pErr } = await supabase.from("quran_ayah_pages").select("*", { count: "exact", head: true });
  console.log(`4. Page Mappings Count: ${pageCount} / 6236 expected ${pageCount === 6236 ? "✓ PASS" : "❌ FAIL"}`);

  // 5. Test RPC yhms_quran_resolve_range
  console.log("\n🧪 5. Testing Range Resolution Engine (Al-Baqarah 1:1 -> 1:5)...");
  const { data: rangeData, error: rpcErr } = await supabase.rpc("yhms_quran_resolve_range", {
    p_surah_start: 2,
    p_ayah_start: 1,
    p_surah_end: 2,
    p_ayah_end: 5,
    p_mushaf_code: "madinah_qpc_604"
  });

  if (rpcErr) {
    console.error("  ❌ RPC Error:", rpcErr.message);
  } else {
    console.log("  ✓ Range Result:", JSON.stringify(rangeData[0], null, 2));
  }

  // 6. Test Multi-page / Juz boundary test (Surah Yasin 36:1 -> 36:83)
  console.log("\n🧪 6. Testing Full Surah Resolution (Surah Ya-Sin 36:1 -> 36:83)...");
  const { data: yasinData } = await supabase.rpc("yhms_quran_resolve_range", {
    p_surah_start: 36,
    p_ayah_start: 1,
    p_surah_end: 36,
    p_ayah_end: 83,
    p_mushaf_code: "madinah_qpc_604"
  });
  console.log("  ✓ Ya-Sin Result:", JSON.stringify(yasinData?.[0], null, 2));

  console.log("\n==================================================");
  if (surahCount === 114 && ayahCount === 6236 && pageCount === 6236 && !rpcErr) {
    console.log("🎉 PHASE 1 VERIFICATION PASSED 100%! READY FOR PHASE 2.");
  } else {
    console.log("⏳ Seeding still in progress or incomplete. Run node scripts/seed-quran.mjs if needed.");
  }
  console.log("==================================================\n");
}

verify();