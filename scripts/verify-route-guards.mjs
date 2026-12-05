// Fails (exit 1) if any API route handler can reach the privileged (service-role) database
// client without passing through a server-side auth guard. Run: npm run test:guards
import fs from "fs";
import path from "path";

const ROOT = path.resolve("supabase/functions/api/routes");
const GUARDS = ["requireSuperAdmin(", "requireSchoolAccess("];
// Intentionally public routes (must not touch the privileged client).
const PUBLIC_ROUTES = new Set(["chat/route.ts"]);

function walk(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(d, e.name)) : e.name === "route.ts" ? [path.join(d, e.name)] : []);
}

let bad = 0;
for (const f of walk(ROOT)) {
  const rel = path.relative(ROOT, f).split(path.sep).join("/");
  const src = fs.readFileSync(f, "utf8");
  const usesPriv = /getSupabaseAdminClient|SUPABASE_SECRET_KEY|service_role/i.test(src);
  if (PUBLIC_ROUTES.has(rel)) {
    if (usesPriv) { console.error(`FAIL  ${rel}: public route uses privileged client`); bad++; }
    continue;
  }
  // every exported handler must call a guard before doing anything else
  const handlers = [...src.matchAll(/export async function (GET|POST|PUT|PATCH|DELETE)\b[^{]*\{/g)];
  for (let i = 0; i < handlers.length; i++) {
    const start = handlers[i].index;
    const end = i + 1 < handlers.length ? handlers[i + 1].index : src.length;
    const body = src.slice(start, end);
    const firstGuard = Math.min(...GUARDS.map((g) => (body.includes(g) ? body.indexOf(g) : Infinity)));
    const firstPriv = body.search(/getSupabaseAdminClient\(|\.from\(|\.rpc\(/);
    const method = handlers[i][1];
    const touchesData = /getSupabaseAdminClient\(|\.from\(|\.rpc\(|logAudit\(/.test(body);
    if (firstGuard === Infinity && !touchesData) console.log(`ok    ${rel} ${method}: no data access`);
    else if (firstGuard === Infinity && !usesPriv) console.log(`rls   ${rel} ${method}: session client only (relies on RLS; migrate to guard later)`);
    else if (firstGuard === Infinity) { console.error(`FAIL  ${rel} ${method}: privileged client without auth guard`); bad++; }
    else if (firstPriv !== -1 && firstPriv < firstGuard) { console.error(`FAIL  ${rel} ${method}: data access before guard`); bad++; }
    else console.log(`ok    ${rel} ${method}`);
  }
  if (src.includes('"YHMS-001"')) console.warn(`warn  ${rel}: hardcoded default school (multi-school work, roadmap Step 3)`);
}
console.log(bad ? `\n${bad} problem(s)` : "\nAll API routes are guarded.");
process.exit(bad ? 1 : 0);
