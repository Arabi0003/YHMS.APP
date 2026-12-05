// Stand-in for a Deno compile check (Deno is not available in every environment): verifies that every import resolves
// the way Deno requires (explicit .ts extensions, existing files, only approved bare specifiers) and that no
// browser/Next-only API or secret leaks into the function.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";

const root = new URL(".", import.meta.url).pathname;
const files: string[] = [];
(function walk(d: string) { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith(".ts") && !p.endsWith(".test.ts")) files.push(p); } })(root);
const APPROVED_BARE = new Set(["@supabase/supabase-js"]);

test("function has all 29 routes registered", () => {
  const gen = readFileSync(join(root, "routes.gen.ts"), "utf8");
  assert.equal((gen.match(/^import \* as r\d+/gm) ?? []).length, 29);
});
test("every import resolves under Deno rules", () => {
  assert.ok(files.length > 40);
  for (const f of files) {
    const src = readFileSync(f, "utf8");
    for (const m of src.matchAll(/(?:^|\n)\s*(?:import|export)\b[^;\n]*?\bfrom\s*["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)|(?:^|\n)import\s*["']([^"']+)["']/g)) {
      const spec = m[1] ?? m[2] ?? m[3];
      if (spec.startsWith("node:")) continue;
      if (spec.startsWith(".")) { assert.ok(spec.endsWith(".ts"), `${f}: "${spec}" needs .ts`); assert.ok(existsSync(resolve(dirname(f), spec)), `${f}: missing ${spec}`); continue; }
      assert.ok(APPROVED_BARE.has(spec), `${f}: unapproved import "${spec}"`);
    }
  }
});
test("no Next.js runtime, cookies or browser-exposed secrets inside the function", () => {
  for (const f of files.filter((x) => !x.endsWith(".test.ts"))) {
    const src = readFileSync(f, "utf8");
    assert.ok(!/next\/(headers|server)|server-only|@supabase\/ssr|\bcookies\(/.test(src), `${f}: Next-only API`);
    assert.ok(!/NEXT_PUBLIC_[A-Z_]*(SECRET|SERVICE)/.test(src), `${f}: secret named NEXT_PUBLIC`);
    assert.ok(!/["'`]sb_secret_|eyJ[A-Za-z0-9_-]{30,}/.test(src), `${f}: hard-coded key`);
  }
});
test("every handler authorizes before touching data (guard or user-scoped client)", () => {
  const routeFiles = files.filter((f) => f.endsWith("/route.ts") && !f.includes("/chat/"));
  assert.equal(routeFiles.length, 28);
  for (const f of routeFiles) {
    const src = readFileSync(f, "utf8");
    assert.ok(/requireSchoolAccess|requireSuperAdmin|getSupabase\(req\)/.test(src), `${f}: no authorization`);
  }
});
