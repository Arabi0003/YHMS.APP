// Pure authorisation rules for staff management. No I/O, so they are fully unit-tested.
// The server NEVER trusts a client-supplied role: `actor` always comes from the verified session.
export type Role = "owner" | "developer" | "maintenance_admin" | "auditor";
export type Status = "active" | "suspended" | "revoked";
export type StaffAction = "set_role" | "suspend" | "reactivate" | "revoke" | "reset_mfa";
export const ROLES: Role[] = ["owner", "developer", "maintenance_admin", "auditor"];
export type Verdict = { ok: true } | { ok: false; reason: string };
const no = (reason: string): Verdict => ({ ok: false, reason });

export function checkCreate(actorRole: Role, newRole: string): Verdict {
  if (actorRole !== "owner") return no("Only an owner can create maintenance staff.");
  if (!ROLES.includes(newRole as Role)) return no("Unknown role.");
  return { ok: true };
}

export function checkStaffAction(i: {
  actor: { id: string; role: Role };
  target: { id: string; role: Role; status: Status };
  action: StaffAction; newRole?: string; activeOwners: number;
}): Verdict {
  const { actor, target, action } = i;
  if (actor.role !== "owner") return no("Only an owner can manage maintenance staff.");
  if (actor.id === target.id) return no("You cannot perform this action on your own account.");
  if (target.status === "revoked") return no("Revoked accounts are final.");
  const lastOwner = target.role === "owner" && target.status === "active" && i.activeOwners <= 1;
  switch (action) {
    case "set_role":
      if (!ROLES.includes(i.newRole as Role)) return no("Unknown role.");
      if (i.newRole === target.role) return no("Account already has that role.");
      if (lastOwner && i.newRole !== "owner") return no("Cannot demote the last active owner.");
      return { ok: true };
    case "suspend":
      if (target.status !== "active") return no("Account is not active.");
      return lastOwner ? no("Cannot suspend the last active owner.") : { ok: true };
    case "reactivate":
      return target.status === "suspended" ? { ok: true } : no("Account is not suspended.");
    case "revoke":
      return lastOwner ? no("Cannot revoke the last active owner.") : { ok: true };
    case "reset_mfa":
      return { ok: true };
    default:
      return no("Unknown action.");
  }
}

/** Anyone may revoke their own sessions; only owners may revoke another person's. */
export function canRevokeSession(actor: { id: string; role: Role }, sessionOwnerId: string): boolean {
  return actor.id === sessionOwnerId || actor.role === "owner";
}

export const REVERIFY_WINDOW_MS = 5 * 60_000;
export function isFresh(reverifiedAt: string | null | undefined, now = Date.now()): boolean {
  if (!reverifiedAt) return false;
  const t = new Date(reverifiedAt).getTime();
  return Number.isFinite(t) && now - t <= REVERIFY_WINDOW_MS && t <= now + 5_000;
}

/** Best-effort device label from a User-Agent string. Informational only; never used for authorisation. */
export function describeDevice(ua: string | null | undefined): string {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox"
    : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Unknown browser";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad|iOS/.test(ua) ? "iOS"
    : /Mac OS X|Macintosh/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Unknown OS";
  return `${browser} on ${os}`;
}
