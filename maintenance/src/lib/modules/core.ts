// Declarative operations modules + pure validation / state-machine logic (no I/O, fully unit-tested).
// The server NEVER trusts the browser: role, state, and every field are re-validated here on each request.
export type Role = "owner" | "developer" | "maintenance_admin" | "auditor";
export type FieldType = "text" | "textarea" | "select" | "date" | "datetime" | "number" | "semver" | "url" | "email" | "staff" | "release";
export type Field = { name: string; label: string; type: FieldType; required?: boolean; options?: [string, string][]; max?: number; min?: number; help?: string };
export type Action = {
  id: string; label: string; roles: Role[]; from: string[]; to: string; reverify?: boolean; danger?: boolean;
  confirm?: string; input?: Field[]; stamp?: Record<string, "actor" | "now">;
};
export type Column = { key: string; label: string; kind?: "status" | "date" | "datetime" | "staff" | "release" | "long" };
export type ModuleDef = {
  id: string; title: string; description: string; table: string; createRoles: Role[]; createLabel: string;
  fields: Field[]; columns: Column[]; actions: Action[]; initialStatus: string; orderBy: string; createReverify?: boolean; emptyText: string;
};

const R_OD: Role[] = ["owner", "developer"], R_OM: Role[] = ["owner", "maintenance_admin"], R_ALL: Role[] = ["owner", "developer", "maintenance_admin"], R_O: Role[] = ["owner"];

export const MODULES: ModuleDef[] = [
  { id: "releases", title: "Releases", table: "maint_releases", description: "Version records for the HMS web app, the maintenance app, Android and iOS. Releases move draft → pending approval → approved → released. Only an owner can approve, and publishing and rollback need a fresh authenticator code. This records and gates releases; it does not itself deploy code.",
    createRoles: R_OD, createLabel: "New release", initialStatus: "draft", orderBy: "created_at", emptyText: "No releases recorded yet.",
    fields: [
      { name: "platform", label: "Platform", type: "select", required: true, options: [["hms_web", "HMS web"], ["maintenance_web", "Maintenance web"], ["android", "Android"], ["ios", "iOS"]] },
      { name: "version", label: "Version (e.g. 1.2.0)", type: "semver", required: true },
      { name: "channel", label: "Channel", type: "select", required: true, options: [["stable", "Stable"], ["beta", "Beta"]] },
      { name: "title", label: "Title", type: "text", required: true, max: 120 },
      { name: "notes", label: "Release notes", type: "textarea", max: 4000 }],
    columns: [{ key: "platform", label: "Platform" }, { key: "version", label: "Version" }, { key: "channel", label: "Channel" }, { key: "title", label: "Title" }, { key: "status", label: "Status", kind: "status" }, { key: "approved_by", label: "Approved by", kind: "staff" }, { key: "released_at", label: "Released", kind: "datetime" }],
    actions: [
      { id: "submit", label: "Submit for approval", roles: R_OD, from: ["draft", "rejected"], to: "pending_approval" },
      { id: "approve", label: "Approve", roles: R_O, from: ["pending_approval"], to: "approved", reverify: true, stamp: { approved_by: "actor", approved_at: "now" }, confirm: "Approve this release?" },
      { id: "reject", label: "Reject", roles: R_O, from: ["pending_approval"], to: "rejected", danger: true },
      { id: "publish", label: "Mark released", roles: R_OD, from: ["approved"], to: "released", reverify: true, stamp: { released_at: "now" }, confirm: "Mark this release as released to users?" },
      { id: "rollback", label: "Roll back", roles: R_O, from: ["released"], to: "rolled_back", reverify: true, danger: true, stamp: { rolled_back_at: "now" }, input: [{ name: "rollback_reason", label: "Reason for rollback", type: "textarea", required: true, max: 1000 }], confirm: "Record a rollback of this release?" }] },
  { id: "deployments", title: "Deployments", table: "maint_deployments", description: "A record of each deployment performed to staging or production. Production deployments can only be recorded for a release that is approved or released. This is history and audit evidence; it does not trigger a deployment.",
    createRoles: R_OD, createLabel: "Record deployment", initialStatus: "started", orderBy: "created_at", emptyText: "No deployments recorded yet.", createReverify: true,
    fields: [
      { name: "environment", label: "Environment", type: "select", required: true, options: [["staging", "Staging"], ["production", "Production"]] },
      { name: "release_id", label: "Release", type: "release", required: true },
      { name: "notes", label: "Notes", type: "textarea", max: 2000 }],
    columns: [{ key: "environment", label: "Environment" }, { key: "release_id", label: "Release", kind: "release" }, { key: "status", label: "Status", kind: "status" }, { key: "created_by", label: "By", kind: "staff" }, { key: "created_at", label: "Started", kind: "datetime" }, { key: "completed_at", label: "Completed", kind: "datetime" }],
    actions: [
      { id: "succeeded", label: "Mark succeeded", roles: R_OD, from: ["started"], to: "succeeded", stamp: { completed_at: "now" } },
      { id: "failed", label: "Mark failed", roles: R_OD, from: ["started"], to: "failed", danger: true, stamp: { completed_at: "now" } },
      { id: "rolled_back", label: "Mark rolled back", roles: R_O, from: ["succeeded"], to: "rolled_back", reverify: true, danger: true, confirm: "Record that this deployment was rolled back?" }] },
  { id: "incidents", title: "Incidents", table: "maint_incidents", description: "Operational incidents with severity and a resolution record.",
    createRoles: R_ALL, createLabel: "Open incident", initialStatus: "open", orderBy: "created_at", emptyText: "No incidents recorded.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 140 },
      { name: "severity", label: "Severity", type: "select", required: true, options: [["low", "Low"], ["medium", "Medium"], ["high", "High"], ["critical", "Critical"]] },
      { name: "description", label: "What is happening", type: "textarea", max: 4000 }],
    columns: [{ key: "title", label: "Incident" }, { key: "severity", label: "Severity", kind: "status" }, { key: "status", label: "Status", kind: "status" }, { key: "created_by", label: "Opened by", kind: "staff" }, { key: "created_at", label: "Opened", kind: "datetime" }, { key: "resolution", label: "Resolution", kind: "long" }],
    actions: [
      { id: "investigate", label: "Start investigating", roles: R_ALL, from: ["open"], to: "investigating" },
      { id: "resolve", label: "Resolve", roles: R_ALL, from: ["open", "investigating"], to: "resolved", stamp: { resolved_at: "now" }, input: [{ name: "resolution", label: "Resolution", type: "textarea", required: true, max: 2000 }] },
      { id: "reopen", label: "Reopen", roles: R_OD, from: ["resolved"], to: "open" }] },
  { id: "tasks", title: "Maintenance tasks", table: "maint_tasks", description: "Assignable maintenance work with due dates.",
    createRoles: R_ALL, createLabel: "New task", initialStatus: "todo", orderBy: "created_at", emptyText: "No maintenance tasks yet.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 140 },
      { name: "assignee", label: "Assign to", type: "staff" },
      { name: "due_date", label: "Due date", type: "date" },
      { name: "description", label: "Details", type: "textarea", max: 2000 }],
    columns: [{ key: "title", label: "Task" }, { key: "assignee", label: "Assignee", kind: "staff" }, { key: "due_date", label: "Due", kind: "date" }, { key: "status", label: "Status", kind: "status" }, { key: "completed_at", label: "Completed", kind: "datetime" }],
    actions: [
      { id: "start", label: "Start", roles: R_ALL, from: ["todo"], to: "doing" },
      { id: "complete", label: "Complete", roles: R_ALL, from: ["todo", "doing"], to: "done", stamp: { completed_at: "now" } },
      { id: "cancel", label: "Cancel", roles: R_ALL, from: ["todo", "doing"], to: "cancelled", danger: true }] },
  { id: "windows", title: "Maintenance windows", table: "maint_windows", description: "Planned maintenance periods. Upcoming windows are published on the public status endpoint so apps can warn users.",
    createRoles: R_OM, createLabel: "Schedule window", initialStatus: "scheduled", orderBy: "starts_at", emptyText: "No maintenance windows scheduled.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 140 },
      { name: "starts_at", label: "Starts", type: "datetime", required: true },
      { name: "ends_at", label: "Ends", type: "datetime", required: true },
      { name: "notes", label: "Notes shown to users", type: "textarea", max: 1000 }],
    columns: [{ key: "title", label: "Window" }, { key: "starts_at", label: "Starts", kind: "datetime" }, { key: "ends_at", label: "Ends", kind: "datetime" }, { key: "status", label: "Status", kind: "status" }],
    actions: [
      { id: "complete", label: "Mark completed", roles: R_OM, from: ["scheduled"], to: "completed" },
      { id: "cancel", label: "Cancel", roles: R_OM, from: ["scheduled"], to: "cancelled", danger: true }] },
  { id: "backups", title: "Backups", table: "maint_backups", description: "Records of backups taken and whether a restore test verified them. The overview warns when the newest verified backup is older than the limit set in Settings. Taking backups is done in Supabase or with your own tooling; this is the evidence trail.",
    createRoles: R_OM, createLabel: "Record backup", initialStatus: "recorded", orderBy: "taken_at", emptyText: "No backups recorded. Record one after you take it.",
    fields: [
      { name: "kind", label: "Kind", type: "select", required: true, options: [["supabase_automatic", "Supabase automatic"], ["manual_dump", "Manual dump"], ["other", "Other"]] },
      { name: "taken_at", label: "Taken at", type: "datetime", required: true },
      { name: "location", label: "Where it is stored", type: "text", max: 300 },
      { name: "size_mb", label: "Size (MB)", type: "number", min: 0 },
      { name: "notes", label: "Notes", type: "textarea", max: 1000 }],
    columns: [{ key: "kind", label: "Kind" }, { key: "taken_at", label: "Taken", kind: "datetime" }, { key: "location", label: "Location" }, { key: "size_mb", label: "MB" }, { key: "status", label: "Verification", kind: "status" }, { key: "verified_by", label: "Verified by", kind: "staff" }],
    actions: [
      { id: "verify", label: "Mark verified", roles: R_OM, from: ["recorded", "failed_verification"], to: "verified", stamp: { verified_by: "actor", verified_at: "now" }, confirm: "Confirm a restore test succeeded for this backup?" },
      { id: "fail", label: "Verification failed", roles: R_OM, from: ["recorded", "verified"], to: "failed_verification", danger: true, stamp: { verified_by: "actor", verified_at: "now" } }] },
  { id: "announcements", title: "Announcements", table: "maint_announcements", description: "Notices for schools and staff. Published announcements appear on the public status endpoint so apps can display them.",
    createRoles: R_OM, createLabel: "New announcement", initialStatus: "draft", orderBy: "created_at", emptyText: "No announcements yet.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 140 },
      { name: "audience", label: "Audience", type: "select", required: true, options: [["everyone", "Everyone"], ["school_admins", "School administrators"], ["teachers", "Teachers"], ["staff", "Staff only"]] },
      { name: "severity", label: "Severity", type: "select", required: true, options: [["info", "Information"], ["warning", "Warning"], ["critical", "Critical"]] },
      { name: "body", label: "Message", type: "textarea", max: 1500 }],
    columns: [{ key: "title", label: "Announcement" }, { key: "audience", label: "Audience" }, { key: "severity", label: "Severity", kind: "status" }, { key: "status", label: "Status", kind: "status" }, { key: "published_at", label: "Published", kind: "datetime" }],
    actions: [
      { id: "publish", label: "Publish", roles: R_OM, from: ["draft"], to: "published", stamp: { published_at: "now" }, confirm: "Publish this announcement?" },
      { id: "archive", label: "Archive", roles: R_OM, from: ["draft", "published"], to: "archived", danger: true }] },
  { id: "changes", title: "Change requests", table: "maint_changes", description: "Planned changes with a risk rating and rollback plan. Owners approve; high-risk approvals need a fresh authenticator code.",
    createRoles: R_OD, createLabel: "New change request", initialStatus: "draft", orderBy: "created_at", emptyText: "No change requests yet.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 140 },
      { name: "risk", label: "Risk", type: "select", required: true, options: [["low", "Low"], ["medium", "Medium"], ["high", "High"]] },
      { name: "description", label: "What will change", type: "textarea", max: 3000 },
      { name: "rollback_plan", label: "Rollback plan", type: "textarea", max: 2000 }],
    columns: [{ key: "title", label: "Change" }, { key: "risk", label: "Risk", kind: "status" }, { key: "status", label: "Status", kind: "status" }, { key: "approved_by", label: "Approved by", kind: "staff" }, { key: "implemented_at", label: "Implemented", kind: "datetime" }],
    actions: [
      { id: "submit", label: "Submit", roles: R_OD, from: ["draft"], to: "submitted" },
      { id: "approve", label: "Approve", roles: R_O, from: ["submitted"], to: "approved", reverify: true, stamp: { approved_by: "actor", approved_at: "now" }, confirm: "Approve this change?" },
      { id: "reject", label: "Reject", roles: R_O, from: ["submitted"], to: "rejected", danger: true },
      { id: "implement", label: "Mark implemented", roles: R_OD, from: ["approved"], to: "implemented", stamp: { implemented_at: "now" } },
      { id: "cancel", label: "Cancel", roles: R_OD, from: ["draft", "submitted", "approved"], to: "cancelled", danger: true }] },
  { id: "access_reviews", title: "Access reviews", table: "maint_access_reviews", description: "Periodic reviews of who has which role. Completing a review records the reviewer, time and findings. Owners only.",
    createRoles: R_O, createLabel: "Start review", initialStatus: "open", orderBy: "created_at", emptyText: "No access reviews yet.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 140 },
      { name: "scope", label: "Scope (e.g. all maintenance staff)", type: "text", max: 300 }],
    columns: [{ key: "title", label: "Review" }, { key: "scope", label: "Scope" }, { key: "status", label: "Status", kind: "status" }, { key: "reviewer", label: "Reviewer", kind: "staff" }, { key: "completed_at", label: "Completed", kind: "datetime" }, { key: "findings", label: "Findings", kind: "long" }],
    actions: [
      { id: "complete", label: "Complete review", roles: R_O, from: ["open"], to: "completed", stamp: { reviewer: "actor", completed_at: "now" }, input: [{ name: "findings", label: "Findings", type: "textarea", required: true, max: 3000 }] },
      { id: "cancel", label: "Cancel", roles: R_O, from: ["open"], to: "cancelled", danger: true }] },
  { id: "runbooks", title: "Runbooks", table: "maint_runbooks", description: "Written procedures for incidents, backups, releases and security events. Only active runbooks are meant to be followed.",
    createRoles: R_ALL, createLabel: "New runbook", initialStatus: "draft", orderBy: "created_at", emptyText: "No runbooks yet.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 140 },
      { name: "category", label: "Category", type: "select", required: true, options: [["incident", "Incident"], ["backup", "Backup"], ["release", "Release"], ["security", "Security"], ["database", "Database"], ["other", "Other"]] },
      { name: "steps", label: "Steps", type: "textarea", required: true, max: 6000 }],
    columns: [{ key: "title", label: "Runbook" }, { key: "category", label: "Category" }, { key: "status", label: "Status", kind: "status" }, { key: "steps", label: "Steps", kind: "long" }],
    actions: [
      { id: "activate", label: "Activate", roles: R_OD, from: ["draft", "retired"], to: "active" },
      { id: "retire", label: "Retire", roles: R_OD, from: ["active"], to: "retired", danger: true }] },
  { id: "issues", title: "Known issues", table: "maint_issues", description: "Problems the team knows about, with a workaround and a fix record.",
    createRoles: R_ALL, createLabel: "Record issue", initialStatus: "open", orderBy: "created_at", emptyText: "No known issues.",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 140 },
      { name: "severity", label: "Severity", type: "select", required: true, options: [["low", "Low"], ["medium", "Medium"], ["high", "High"], ["critical", "Critical"]] },
      { name: "description", label: "Description", type: "textarea", max: 3000 }],
    columns: [{ key: "title", label: "Issue" }, { key: "severity", label: "Severity", kind: "status" }, { key: "status", label: "Status", kind: "status" }, { key: "workaround", label: "Workaround", kind: "long" }, { key: "fixed_at", label: "Fixed", kind: "datetime" }],
    actions: [
      { id: "workaround", label: "Add workaround", roles: R_ALL, from: ["open"], to: "workaround", input: [{ name: "workaround", label: "Workaround", type: "textarea", required: true, max: 2000 }] },
      { id: "fix", label: "Mark fixed", roles: R_ALL, from: ["open", "workaround"], to: "fixed", stamp: { fixed_at: "now" } },
      { id: "wont_fix", label: "Won't fix", roles: R_OD, from: ["open", "workaround"], to: "wont_fix", danger: true }] },
];
export const moduleById = (id: string) => MODULES.find((m) => m.id === id);

const SEMVER = /^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$/, UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type Validated = { ok: true; values: Record<string, unknown> } | { ok: false; error: string };

/** Whitelist-only: unknown keys are dropped (no mass assignment). Blank optional values become null. */
export function validateFields(fields: Field[], body: Record<string, unknown>): Validated {
  const values: Record<string, unknown> = {};
  for (const f of fields) {
    const raw = body[f.name];
    const blank = raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "");
    if (blank) { if (f.required) return { ok: false, error: `${f.label} is required.` }; values[f.name] = null; continue; }
    if (f.type === "number") {
      const n = typeof raw === "number" ? raw : Number(raw);
      if (!Number.isFinite(n) || (f.min !== undefined && n < f.min)) return { ok: false, error: `${f.label} must be a valid number${f.min !== undefined ? ` ≥ ${f.min}` : ""}.` };
      values[f.name] = n; continue;
    }
    if (typeof raw !== "string") return { ok: false, error: `${f.label} is invalid.` };
    const s = raw.trim();
    const max = f.max ?? (f.type === "textarea" ? 4000 : 300);
    if (s.length > max) return { ok: false, error: `${f.label} is too long (max ${max}).` };
    switch (f.type) {
      case "select": if (!f.options?.some(([v]) => v === s)) return { ok: false, error: `${f.label} is invalid.` }; break;
      case "semver": if (!SEMVER.test(s)) return { ok: false, error: `${f.label} must look like 1.2.3.` }; break;
      case "url": if (!/^https?:\/\/[^\s]+$/i.test(s)) return { ok: false, error: `${f.label} must be an http(s) URL.` }; break;
      case "email": if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return { ok: false, error: `${f.label} must be an email address.` }; break;
      case "staff": case "release": if (!UUID.test(s)) return { ok: false, error: `${f.label} is invalid.` }; break;
      case "date": if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s + "T00:00:00Z"))) return { ok: false, error: `${f.label} must be a valid date.` }; break;
      case "datetime": { const t = Date.parse(s); if (Number.isNaN(t)) return { ok: false, error: `${f.label} must be a valid date and time.` }; values[f.name] = new Date(t).toISOString(); continue; }
    }
    values[f.name] = s;
  }
  return { ok: true, values };
}

export type Plan = { ok: true; patch: Record<string, unknown>; action: Action } | { ok: false; error: string; status: 400 | 403 | 404 | 409 };
/** Decide whether `role` may run `actionId` on a row in its current state; returns the exact column patch. */
export function planAction(mod: ModuleDef, actionId: string, row: { status: string }, role: Role, actorId: string, input: Record<string, unknown>, now = new Date()): Plan {
  const a = mod.actions.find((x) => x.id === actionId);
  if (!a) return { ok: false, error: "Unknown action.", status: 404 };
  if (!a.roles.includes(role)) return { ok: false, error: "Your role cannot perform this action.", status: 403 };
  if (!a.from.includes(row.status)) return { ok: false, error: `Not allowed while status is “${row.status}”.`, status: 409 };
  const v = a.input ? validateFields(a.input, input) : ({ ok: true, values: {} } as Validated);
  if (!v.ok) return { ok: false, error: v.error, status: 400 };
  const patch: Record<string, unknown> = { ...v.values, status: a.to, updated_at: now.toISOString() };
  for (const [col, what] of Object.entries(a.stamp ?? {})) patch[col] = what === "actor" ? actorId : now.toISOString();
  return { ok: true, patch, action: a };
}

export function compareSemver(a: string, b: string): number {
  const p = (v: string) => v.split("-")[0].split(".").map(Number);
  const [x, y] = [p(a), p(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  const [ax, bx] = [a.includes("-"), b.includes("-")];
  return ax === bx ? 0 : ax ? -1 : 1;
}
export function validatePolicy(latest: string, min: string): string | null {
  if (!SEMVER.test(latest) || !SEMVER.test(min)) return "Versions must look like 1.2.3.";
  return compareSemver(min, latest) > 0 ? "Minimum supported version cannot be higher than the latest version." : null;
}

// ---------- settings (whitelist; unknown keys rejected)
export const SETTINGS: { key: string; label: string; help: string; default: string; kind: "int" | "text"; min?: number; max?: number }[] = [
  { key: "backup_max_age_days", label: "Backup warning threshold (days)", help: "The overview warns when the newest verified backup is older than this.", default: "7", kind: "int", min: 1, max: 365 },
  { key: "public_status_message", label: "Public status message", help: "Optional short message returned by the public status endpoint (max 200 characters).", default: "", kind: "text", max: 200 },
];
export function validateSetting(key: string, raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const s = SETTINGS.find((x) => x.key === key);
  if (!s) return { ok: false, error: "Unknown setting." };
  const v = typeof raw === "number" ? String(raw) : typeof raw === "string" ? raw.trim() : null;
  if (v === null) return { ok: false, error: `${s.label} is invalid.` };
  if (s.kind === "int") {
    if (!/^\d{1,4}$/.test(v)) return { ok: false, error: `${s.label} must be a whole number.` };
    const n = Number(v);
    if (n < (s.min ?? 0) || n > (s.max ?? 9999)) return { ok: false, error: `${s.label} must be between ${s.min} and ${s.max}.` };
    return { ok: true, value: String(n) };
  }
  if (v.length > (s.max ?? 200)) return { ok: false, error: `${s.label} is too long (max ${s.max}).` };
  if (/[<>]/.test(v)) return { ok: false, error: `${s.label} cannot contain < or >.` };
  return { ok: true, value: v };
}

// ---------- backups
export type BackupAlert = { level: "ok" | "warning" | "critical"; message: string };
/** `lastVerifiedAt` = taken_at of the newest verified backup (ISO) or null. */
export function backupAlert(lastVerifiedAt: string | null, maxAgeDays: number, now = new Date()): BackupAlert {
  if (!lastVerifiedAt) return { level: "critical", message: "No verified backup is on record." };
  const days = (now.getTime() - Date.parse(lastVerifiedAt)) / 86_400_000;
  if (days > maxAgeDays) return { level: "warning", message: `Newest verified backup is ${Math.floor(days)} day(s) old (limit ${maxAgeDays}).` };
  return { level: "ok", message: `Newest verified backup is ${Math.max(0, Math.floor(days))} day(s) old.` };
}

// ---------- public app-version decision
export type Policy = { latest_version: string; min_supported_version: string; update_url: string | null; message: string | null };
export function versionDecision(p: Policy, client: string | null) {
  const valid = client !== null && SEMVER.test(client);
  return {
    latestVersion: p.latest_version, minSupportedVersion: p.min_supported_version, updateUrl: p.update_url, message: p.message,
    updateAvailable: valid ? compareSemver(client!, p.latest_version) < 0 : null,
    forceUpdate: valid ? compareSemver(client!, p.min_supported_version) < 0 : null,
  };
}
