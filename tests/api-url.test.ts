import test from "node:test";
import assert from "node:assert/strict";
import { apiBase, buildApiUrl } from "../src/lib/api-url.ts";

test("apiBase prefers explicit URL, else the Supabase function URL, trims slashes", () => {
  assert.equal(apiBase({ NEXT_PUBLIC_API_BASE_URL: "https://a.example/fn/api//", NEXT_PUBLIC_SUPABASE_URL: "https://s.supabase.co" }), "https://a.example/fn/api");
  assert.equal(apiBase({ NEXT_PUBLIC_SUPABASE_URL: "https://s.supabase.co/" }), "https://s.supabase.co/functions/v1/api");
  assert.equal(apiBase({}), "");
});
test("buildApiUrl maps /api/* and leaves other URLs alone", () => {
  const b = "https://s.supabase.co/functions/v1/api";
  assert.equal(buildApiUrl(b, "/api/admin/classes?x=1&y=2"), `${b}/admin/classes?x=1&y=2`);
  assert.equal(buildApiUrl(b, "/api/chat"), `${b}/chat`);
  assert.equal(buildApiUrl(b, "https://api.aladhan.com/v1/x"), "https://api.aladhan.com/v1/x");
  assert.throws(() => buildApiUrl("", "/api/chat"), /not configured/);
});
