import test from "node:test";
import assert from "node:assert/strict";
import { handle, routeKey, allowedOrigins, DEFAULT_ORIGINS, type RouteTable } from "./router.ts";
import { bearerToken, currentRequest } from "./shim/context.ts";
import { NextResponse } from "./shim/next-server.ts";

const O = ["https://yalerima-yhms.web.app"];
const routes: RouteTable = {
  "admin/ping": {
    GET: async (req) => NextResponse.json({ ok: true, token: bearerToken(), same: currentRequest() === req }),
    POST: () => { throw new Error("secret detail"); },
  },
};
const req = (path: string, init: RequestInit = {}) => new Request("https://x.supabase.co/functions/v1/api" + path, init);

test("routeKey extracts the route from function-style and plain paths", () => {
  assert.equal(routeKey("/functions/v1/api/admin/classes"), "admin/classes");
  assert.equal(routeKey("/functions/v1/api/admin/classes/"), "admin/classes");
  assert.equal(routeKey("/api/chat"), "chat");
  assert.equal(routeKey("/functions/v1/other"), null);
});
test("dispatch, request context and bearer parsing", async () => {
  const r = await handle(req("/admin/ping", { headers: { authorization: "Bearer abc.def.ghi", origin: O[0] } }), routes, O);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true, token: "abc.def.ghi", same: true });
  assert.equal(r.headers.get("access-control-allow-origin"), O[0]);
  assert.equal(r.headers.get("cache-control"), "no-store");
});
test("bearer token: rejects malformed headers", () => {
  for (const h of ["", "Basic abc", "Bearer", "Bearer a b", "bearer x;y"]) assert.equal(bearerToken(new Request("https://x", { headers: h ? { authorization: h } : {} })), null, h);
  assert.equal(bearerToken(new Request("https://x", { headers: { authorization: "bearer a.b-c_d" } })), "a.b-c_d");
});
test("unknown route 404, wrong method 405, handler error 500 without leaking details", async () => {
  assert.equal((await handle(req("/nope"), routes, O)).status, 404);
  assert.equal((await handle(req("/admin/ping", { method: "DELETE" }), routes, O)).status, 405);
  const e = await handle(req("/admin/ping", { method: "POST" }), routes, O);
  assert.equal(e.status, 500);
  assert.ok(!(await e.text()).includes("secret detail"));
});
test("CORS: preflight allowed for the site only", async () => {
  const ok = await handle(req("/admin/ping", { method: "OPTIONS", headers: { origin: O[0] } }), routes, O);
  assert.equal(ok.status, 204); assert.equal(ok.headers.get("access-control-allow-origin"), O[0]);
  assert.match(ok.headers.get("access-control-allow-headers")!, /authorization/);
  const bad = await handle(req("/admin/ping", { method: "OPTIONS", headers: { origin: "https://evil.example" } }), routes, O);
  assert.equal(bad.headers.get("access-control-allow-origin"), null);
  const noOrigin = await handle(req("/admin/ping"), routes, O);
  assert.equal(noOrigin.headers.get("access-control-allow-origin"), null);
});
test("allowed origins: env override, safe default", () => {
  assert.deepEqual(allowedOrigins(undefined), DEFAULT_ORIGINS);
  assert.deepEqual(allowedOrigins(" https://a.example , https://b.example "), ["https://a.example", "https://b.example"]);
  assert.ok(!DEFAULT_ORIGINS.includes("*"));
});
