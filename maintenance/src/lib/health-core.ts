// Pure helpers (no I/O) so they can be unit-tested.
export type Check = { id: string; name: string; status: "ok" | "fail" | "not_configured"; detail: string; latencyMs: number };

/** Overall status: any failure = degraded/down; not_configured never counts as healthy or failed. */
export function summarize(checks: Pick<Check, "status">[]): { overall: "healthy" | "degraded" | "down" | "unknown"; ok: number; fail: number; notConfigured: number } {
  const ok = checks.filter((c) => c.status === "ok").length, fail = checks.filter((c) => c.status === "fail").length;
  const notConfigured = checks.length - ok - fail;
  const overall = checks.length === 0 || ok + fail === 0 ? "unknown" : fail === 0 ? "healthy" : ok === 0 ? "down" : "degraded";
  return { overall, ok, fail, notConfigured };
}
