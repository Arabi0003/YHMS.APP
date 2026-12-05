// HIFZ-MAINTENANCE feature registry (definitions). Runtime on/off state lives in public.maint_feature_state.
// HONESTY RULES (enforced by tests):
//  - Only `wired: true` controls can be switched; each names the code that reads it (`impl`).
//  - `implemented` + not wired = enforced in code, shown as locked (e.g. mandatory MFA). It is NOT a switch.
//  - `planned` / `requires_*` entries are documentation of intended capability and can never be toggled.
export type Role = "owner" | "developer" | "maintenance_admin" | "auditor";
export type Kind = "flag" | "config" | "permission" | "entitlement" | "operational" | "security" | "deployment" | "experimental";
export type Status = "implemented" | "planned" | "requires_deploy" | "requires_infra";
export type Category =
  | "Security" | "Authentication" | "Staff and roles" | "HMS platform" | "Schools and campuses" | "Subscriptions"
  | "Students and parents" | "Teachers and classes" | "Attendance" | "Hifz" | "Murajaah" | "Qur'an content"
  | "Assessment and reports" | "Notifications" | "Storage" | "Database" | "Monitoring" | "Releases"
  | "Android" | "iOS" | "Deployment" | "Backups" | "Integrations" | "Audit" | "Operations";

export type Feature = {
  id: string; name: string; description: string; category: Category; kind: Kind;
  scope: "hms" | "maintenance" | "school" | "platform";
  status: Status; wired: boolean; defaultEnabled?: boolean; minRole: Role;
  dependsOn?: string[]; impl: string;
};

const O: Role = "owner", D: Role = "developer", M: Role = "maintenance_admin";
type Opt = { wired?: boolean; def?: boolean; deps?: string[] };
const f = (id: string, name: string, description: string, category: Category, kind: Kind, scope: Feature["scope"],
  status: Status, minRole: Role, impl: string, o: Opt = {}): Feature =>
  ({ id, name, description, category, kind, scope, status, wired: !!o.wired, defaultEnabled: o.def, minRole, dependsOn: o.deps, impl });

export const FEATURES: Feature[] = [
  // ---- Wired, switchable controls (read by running code)
  f("hms.chatbot.enabled", "Help chat assistant", "Turns the HMS keyword help assistant (/api/chat) on or off. When off the API answers 503.", "HMS platform", "flag", "hms", "implemented", D, "src/app/api/chat/route.ts via src/lib/features.ts", { wired: true, def: true }),
  f("hms.maintenance_mode", "HMS maintenance mode", "Blocks school administrators, teachers and viewers from the privileged HMS API (503) while platform owners keep access. Use during migrations or incidents.", "HMS platform", "flag", "hms", "implemented", O, "src/lib/auth/school-guard.ts via src/lib/features.ts", { wired: true, def: false }),
  // ---- Enforced in code, shown locked
  f("security.mfa.mandatory", "Mandatory two-factor authentication", "Every maintenance account must enrol a TOTP authenticator; no console access before MFA.", "Authentication", "security", "maintenance", "implemented", O, "maintenance/src/lib/auth.ts requireStaff()"),
  f("security.totp.replay_protection", "Authenticator code replay protection", "A time-step can be used once per account.", "Authentication", "security", "maintenance", "implemented", O, "api/auth/mfa/verify, api/auth/reverify"),
  f("security.recovery_codes", "Single-use recovery codes", "Ten hashed codes issued at enrolment; each works once.", "Authentication", "security", "maintenance", "implemented", O, "api/auth/mfa/verify"),
  f("security.password.policy", "Password policy", "Minimum 12 characters with upper-case, lower-case and a digit; scrypt hashing.", "Authentication", "security", "maintenance", "implemented", O, "src/lib/crypto.ts"),
  f("security.password.forced_change", "Forced first-login password change", "Admin-created accounts cannot use the console until the temporary password is changed.", "Authentication", "security", "maintenance", "implemented", O, "src/lib/auth.ts requireStaff()"),
  f("security.login.rate_limit", "Login and MFA rate limiting", "5 failed attempts per account and 20 per IP in 15 minutes lock further attempts.", "Security", "security", "maintenance", "implemented", O, "src/lib/auth.ts isRateLimited()"),
  f("security.session.timeouts", "Session timeouts", "30 minutes idle and 12 hours absolute; HttpOnly SameSite=Strict cookie.", "Security", "security", "maintenance", "implemented", O, "src/lib/auth.ts"),
  f("security.reverify.sensitive", "Step-up re-verification", "Sensitive actions need a fresh authenticator code within 5 minutes.", "Security", "security", "maintenance", "implemented", O, "src/lib/policy.ts isFresh()"),
  f("security.new_ip_alert", "New-IP sign-in alert", "Records a warning audit event when an account signs in from a never-seen IP.", "Security", "security", "maintenance", "implemented", O, "api/auth/login"),
  f("security.audit.append_only", "Append-only audit trail", "Database trigger blocks update and delete of audit events.", "Audit", "security", "maintenance", "implemented", O, "database/022_maintenance_core.sql"),
  f("staff.owner_only_management", "Owner-only staff management", "Only owners create, re-role, suspend, revoke or MFA-reset staff; never on themselves; last owner protected.", "Staff and roles", "permission", "maintenance", "implemented", O, "src/lib/policy.ts checkStaffAction()"),
  f("staff.session_revocation", "Session revocation", "Staff revoke their own sessions; owners revoke anyone's (with step-up).", "Staff and roles", "permission", "maintenance", "implemented", O, "api/sessions"),
  f("hms.school.activation", "School activation control", "Owners, developers and maintenance admins can activate or deactivate a school; inactive schools are refused by the HMS API.", "Schools and campuses", "operational", "hms", "implemented", M, "api/hms/schools/[id] + school-guard"),
  f("quran.integrity.check", "Qur'an integrity verification", "Compares stored surahs and ayahs against the canonical 114 / 6,236 structure (read-only).", "Qur'an content", "operational", "hms", "implemented", M, "src/lib/quran-canon.ts"),
  f("monitor.health.checks", "System health checks", "Real checks of database, auth, storage, HMS reachability and migration presence, stored as history.", "Monitoring", "operational", "platform", "implemented", M, "src/lib/health.ts"),
  f("monitor.hms.overview", "HMS overview", "Live record counts across schools, users and learning activity (counts only, no personal data).", "HMS platform", "operational", "hms", "implemented", M, "console/hms"),
  // ---- Planned: need new HMS modules (code + migrations)
  f("schools.campuses", "Campus management", "Multiple campuses per school with scoped staff and reporting.", "Schools and campuses", "operational", "hms", "planned", O, "needs campuses table + HMS module (roadmap step 4)"),
  f("schools.registration", "School registration workflow", "Create a school with profile, logo, primary administrator and plan in one flow.", "Schools and campuses", "operational", "hms", "planned", O, "HMS roadmap step 3"),
  f("schools.logo_branding", "School logo and branding", "Per-school logo and institutional details.", "Schools and campuses", "config", "school", "requires_infra", O, "needs storage bucket + upload code"),
  f("subs.plans", "Subscription plans", "Define plans, durations and feature entitlements.", "Subscriptions", "entitlement", "platform", "planned", O, "HMS roadmap step 5"),
  f("subs.enforcement", "Subscription access enforcement", "Restrict school access by subscription status, with grace periods.", "Subscriptions", "entitlement", "platform", "planned", O, "HMS roadmap step 5; hooks into school-guard", { deps: ["hms.school.activation"] }),
  f("subs.expiry_alerts", "Expiry notifications", "Notify administrators before a subscription expires.", "Subscriptions", "operational", "platform", "requires_infra", O, "needs subscriptions + email provider", { deps: ["subs.plans", "notify.email.delivery"] }),
  f("subs.payment_records", "Payment records", "Record and verify school payments.", "Subscriptions", "operational", "platform", "planned", O, "needs payments table"),
  f("students.import_export", "Student import and export", "Bulk CSV import with validation and export.", "Students and parents", "operational", "school", "planned", M, "needs HMS endpoint"),
  f("students.transfer", "Student transfer between classes", "Audited class transfer preserving history.", "Students and parents", "operational", "school", "planned", M, "needs HMS endpoint"),
  f("parents.portal", "Parent portal", "Guardians view their children's progress.", "Students and parents", "flag", "school", "planned", O, "no parent UI/login exists in HMS"),
  f("students.portal", "Student portal", "Students view their own records.", "Students and parents", "flag", "school", "planned", O, "no student login exists in HMS"),
  f("teachers.class_scoping", "Teacher class scoping", "Teachers limited to assigned classes in every API.", "Teachers and classes", "permission", "school", "planned", D, "HMS roadmap steps 7-9"),
  f("teachers.portal", "Teacher portal", "Teacher-specific interface and login.", "Teachers and classes", "flag", "school", "planned", O, "HMS login currently admits super_admin only"),
  f("classes.timetables", "Timetables", "Class and teacher timetables.", "Teachers and classes", "operational", "school", "planned", M, "no timetable tables"),
  f("attendance.student", "Student attendance", "Daily attendance capture and statistics.", "Attendance", "operational", "school", "implemented", M, "api/admin/attendance (exists; UI completion pending)"),
  f("attendance.teacher", "Teacher attendance", "Teacher attendance records.", "Attendance", "operational", "school", "planned", M, "no teacher attendance table"),
  f("attendance.corrections", "Authorised attendance corrections", "Corrections with approval and history.", "Attendance", "operational", "school", "planned", M, "HMS roadmap step 9"),
  f("hifz.targets", "Memorisation targets", "Targets and adjustments per student.", "Hifz", "operational", "school", "implemented", M, "api/admin/hifz/targets (now guarded)"),
  f("hifz.daily_records", "Daily Hifz records", "Sabaq records and assessments.", "Hifz", "operational", "school", "implemented", M, "api/admin/hifz/daily-records (now guarded)"),
  f("hifz.sabqi", "Sabqi tracking", "Distinct Sabqi (recent revision) stage.", "Hifz", "operational", "school", "planned", D, "not found as a distinct concept in HMS"),
  f("hifz.examinations", "Hifz examinations", "Exam scheduling and results.", "Hifz", "operational", "school", "planned", M, "no exam tables"),
  f("hifz.certificates", "Certificates and achievements", "Certificates for completed milestones.", "Hifz", "operational", "school", "planned", M, "no certificate tables"),
  f("murajaah.plans", "Murajaah plans", "Revision plans and daily records.", "Murajaah", "operational", "school", "implemented", M, "api/admin/murajaah/* (RLS-only; guard migration pending)"),
  f("murajaah.stability", "Retention stability tracking", "Per-juz stability states and heatmap.", "Murajaah", "operational", "school", "implemented", M, "student_murajaah_stability"),
  f("risk.engine", "Student risk engine", "Explainable risk classification from recorded data.", "Assessment and reports", "operational", "school", "implemented", D, "api/admin/risk/evaluate (now guarded)"),
  f("risk.configurable_thresholds", "Configurable risk thresholds", "School-level criteria for risk levels.", "Assessment and reports", "config", "school", "planned", D, "thresholds are in code today", { deps: ["risk.engine"] }),
  f("reports.student", "Student reports", "Comprehensive individual report.", "Assessment and reports", "operational", "school", "planned", M, "HMS roadmap step 12"),
  f("reports.class", "Class reports", "Class-level progress and attendance.", "Assessment and reports", "operational", "school", "planned", M, "HMS roadmap step 12"),
  f("reports.school", "School reports", "School-wide analytics across campuses, classes, attendance and Hifz progress.", "Assessment and reports", "operational", "school", "planned", M, "HMS roadmap step 12"),
  f("reports.pdf_excel_export", "PDF and Excel export", "Printable and spreadsheet exports.", "Assessment and reports", "operational", "school", "planned", M, "export formats exist in schema only"),
  f("quran.content.corrections", "Controlled Qur'an text corrections", "Owner-approved, versioned corrections with rollback and full audit. Never edited casually.", "Qur'an content", "operational", "hms", "planned", O, "needs versioned content tables + approval flow", { deps: ["quran.integrity.check"] }),
  f("quran.content.versioning", "Qur'an content versioning", "Version history of Qur'an datasets.", "Qur'an content", "operational", "hms", "planned", O, "needs version tables"),
  f("quran.translations", "Translation resources", "Manage translation datasets.", "Qur'an content", "operational", "hms", "planned", D, "no translation tables"),
  f("quran.recitation_audio", "Recitation audio resources", "Audio for reference recitation.", "Qur'an content", "operational", "hms", "requires_infra", D, "needs storage bucket"),
  f("notify.email.delivery", "Email delivery", "Send security and maintenance email from the maintenance contact address.", "Notifications", "operational", "platform", "requires_infra", O, "needs SMTP credentials supplied by the owner"),
  f("notify.security_alert_email", "Security alert emails", "Email the owner on suspicious sign-ins.", "Notifications", "operational", "maintenance", "requires_infra", O, "needs SMTP", { deps: ["notify.email.delivery", "security.new_ip_alert"] }),
  f("notify.password_recovery_email", "Password recovery by email", "Verified email recovery for staff.", "Authentication", "operational", "maintenance", "requires_infra", O, "needs SMTP; terminal break-glass reset exists meanwhile", { deps: ["notify.email.delivery"] }),
  f("notify.school_announcements", "School announcements", "Delivery to staff and parents.", "Notifications", "operational", "school", "planned", M, "dashboard_notifications has no delivery channel"),
  f("storage.uploads", "File and audio uploads", "Storage buckets and policies for uploads.", "Storage", "operational", "hms", "requires_infra", D, "no buckets or upload code exist"),
  f("storage.usage_monitoring", "Storage usage monitoring", "Track bucket size and growth.", "Storage", "operational", "platform", "requires_infra", M, "needs buckets", { deps: ["storage.uploads"] }),
  f("db.migration_status", "Migration presence check", "Detects which migrations are applied (via sentinel tables/columns).", "Database", "operational", "platform", "implemented", D, "src/lib/health.ts"),
  f("db.backup_records", "Backup records", "Record backups taken and whether a restore test verified them. Records evidence only; it does not take backups.", "Backups", "operational", "platform", "implemented", O, "backups module with verification"),
  f("db.restore_runbook", "Recovery procedures", "Documented, tested recovery steps.", "Backups", "operational", "platform", "planned", O, "RECOVERY guide pending"),
  f("db.migration_runner", "Controlled migration runner", "Apply reviewed migrations with approval.", "Database", "operational", "platform", "requires_infra", O, "needs Supabase management credentials; production needs explicit approval"),
  f("release.records", "Release records", "Versions, notes, approvals, rollback records.", "Releases", "operational", "platform", "implemented", D, "maintenance/src/lib/modules/core.ts (releases), api/m/[module]"),
  f("release.approval", "Release approval", "Owner approval gate before deployment.", "Releases", "permission", "platform", "implemented", O, "core.ts planAction: owner-only approve with step-up", { deps: ["release.records"] }),
  f("android.release_management", "Android release management", "APK/AAB versions, update notices, download page.", "Android", "operational", "platform", "implemented", D, "releases module (platform=android) + app version policy"),
  f("android.force_update", "Android forced update", "Require minimum app version.", "Android", "flag", "platform", "requires_deploy", D, "needs mobile client", { deps: ["android.release_management"] }),
  f("ios.release_management", "iOS release management", "iOS build and TestFlight records.", "iOS", "operational", "platform", "implemented", D, "releases module (platform=ios) + app version policy"),
  f("deploy.firebase_app_hosting", "Firebase deployment", "Dedicated Firebase project for the maintenance app.", "Deployment", "deployment", "maintenance", "requires_infra", O, "needs Firebase login and Blaze billing approval"),
  f("deploy.history", "Deployment history", "Record deployments per environment.", "Deployment", "operational", "platform", "implemented", D, "deployments module, api/m/deployments"),
  f("integrations.hms_health_link", "HMS reachability check", "Checks the HMS site when HMS_BASE_URL is configured.", "Integrations", "operational", "platform", "implemented", M, "src/lib/health.ts"),
  f("audit.export", "Audit export", "Export audit history for review.", "Audit", "operational", "maintenance", "implemented", O, "api/audit/export + lib/csv.ts"),
  f("audit.access_reviews", "Access reviews", "Periodic review of staff roles.", "Staff and roles", "operational", "maintenance", "implemented", O, "access_reviews module (migration 026)", { deps: ["staff.owner_only_management"] }),
  // ---- Operations module (migration 025)
  f("ops.incidents.tracking", "Incident tracking", "Open, investigate and resolve operational incidents; resolving needs a written resolution.", "Operations", "operational", "platform", "implemented", M, "api/m/incidents; core.ts incidents module"),
  f("ops.incidents.severity", "Incident severity levels", "Low, medium, high and critical severities; open critical incidents raise a banner on the overview.", "Operations", "operational", "platform", "implemented", M, "console/page.tsx"),
  f("ops.tasks.assignment", "Maintenance task assignment", "Create tasks and assign them to active staff; the server verifies the assignee.", "Operations", "operational", "maintenance", "implemented", M, "api/m/tasks"),
  f("ops.tasks.due_dates", "Task due dates and completion", "Optional due dates and an automatic completion timestamp.", "Operations", "operational", "maintenance", "implemented", M, "core.ts tasks module"),
  f("ops.windows.scheduling", "Maintenance window scheduling", "Schedule planned maintenance with start and end validation; owners and maintenance administrators only.", "Operations", "operational", "platform", "implemented", M, "api/m/windows"),
  f("ops.windows.public_status", "Public maintenance status", "Active and upcoming windows and the maintenance-mode flag are published at /api/public/status without exposing staff or incident text.", "Operations", "operational", "platform", "implemented", M, "api/public/status"),
  f("ops.settings.editable", "Editable operational settings", "Owner-only settings with validation and step-up; the backup warning threshold is read by the overview.", "Operations", "config", "maintenance", "implemented", O, "api/settings; console/settings"),
  f("ops.overview.summary", "Operations overview", "Live counts of open incidents, releases awaiting approval, open tasks and the next window.", "Monitoring", "operational", "maintenance", "implemented", "auditor" as Role, "console/page.tsx"),
  f("backups.verification_workflow", "Backup verification workflow", "Recorded backups are marked verified or failed with who and when; verified is only reachable from recorded or failed.", "Backups", "operational", "platform", "implemented", M, "core.ts backups module"),
  f("backups.staleness_alert", "Stale backup warning", "Warns when no verified backup exists or the newest is older than the configured number of days.", "Backups", "operational", "platform", "implemented", M, "core.ts backupAlert()"),
  f("release.rollback_records", "Release rollback records", "Rolling back a released version needs an owner, a written reason and a fresh authenticator code.", "Releases", "operational", "platform", "implemented", O, "core.ts releases rollback action"),
  f("release.semver_validation", "Version format validation", "Release and policy versions must be valid semantic versions; duplicates per platform are rejected.", "Releases", "operational", "platform", "implemented", D, "core.ts validateFields; migration 025 unique(platform, version)"),
  f("release.publish_stepup", "Step-up for publishing", "Marking a release as released needs re-verification and a prior owner approval.", "Releases", "security", "platform", "implemented", D, "core.ts releases publish action"),
  f("deploy.production_guard", "Production deployment guard", "A production deployment can only be recorded for an approved or released release, with step-up.", "Deployment", "security", "platform", "implemented", D, "api/m/[module]/route.ts"),
  f("android.version_policy", "Android version policy", "Publishes latest and minimum supported Android versions, an https update link and a message.", "Android", "config", "platform", "implemented", D, "api/policy/[platform]"),
  f("ios.version_policy", "iOS version policy", "Publishes latest and minimum supported iOS versions, an https update link and a message.", "iOS", "config", "platform", "implemented", D, "api/policy/[platform]"),
  f("api.public_app_version", "Public app-version endpoint", "Tells a client whether an update is available or required for its version; read-only and cacheable for 60 seconds.", "Integrations", "operational", "platform", "implemented", D, "api/public/app-version"),
  f("security.workflow_state_machine", "Server-enforced workflows", "Every action is checked against role and current status on the server; stale clicks are rejected with a compare-and-set.", "Security", "security", "maintenance", "implemented", O, "core.ts planAction; api/m/[module]/[id]"),
  f("security.mass_assignment_protection", "Field whitelisting", "Only declared fields are accepted; status, approver and timestamps cannot be supplied by the browser.", "Security", "security", "maintenance", "implemented", O, "core.ts validateFields, planAction"),
  f("security.auditor_read_only", "Auditor read-only access", "Auditors can view every operations page but no create or action route accepts them.", "Security", "permission", "maintenance", "implemented", "auditor" as Role, "core.ts role lists"),
  f("audit.operations_actions", "Operations audit trail", "Every create, workflow action, denial, setting and policy change is written to the append-only audit log.", "Audit", "operational", "maintenance", "implemented", O, "audit() calls in api/m, api/policy, api/settings"),
  f("security.public_endpoint_hardening", "Public endpoint boundary", "Only /api/public is cacheable; everything else is sent with no-store, and public routes return no private data.", "Security", "security", "maintenance", "implemented", O, "next.config.ts"),
  // ---- Governance modules (migration 026), audit export, HMS accounts
  f("ops.announcements.drafts", "Announcement drafts", "Write an announcement as a draft before anyone sees it.", "Operations", "operational", "platform", "implemented", M, "api/m/announcements"),
  f("ops.announcements.publish", "Announcement publishing", "Publishing stamps the time and is limited to owners and maintenance administrators.", "Operations", "operational", "platform", "implemented", M, "core.ts announcements publish"),
  f("ops.announcements.audience", "Announcement audience and severity", "Target everyone, school administrators, teachers or staff, at info, warning or critical level.", "Operations", "operational", "platform", "implemented", M, "core.ts announcements fields"),
  f("ops.announcements.public_feed", "Public announcement feed", "Published announcements are included in /api/public/status for apps to display.", "Operations", "operational", "platform", "implemented", M, "api/public/status"),
  f("change.requests", "Change requests", "Planned changes with a risk rating, description and rollback plan.", "Operations", "operational", "platform", "implemented", D, "api/m/changes"),
  f("change.owner_approval", "Change approval by owner", "Only an owner can approve or reject a submitted change; approval needs a fresh authenticator code.", "Operations", "permission", "platform", "implemented", O, "core.ts changes approve"),
  f("change.implementation_record", "Change implementation record", "Approved changes are marked implemented with a timestamp; unapproved ones cannot be.", "Operations", "operational", "platform", "implemented", D, "core.ts changes implement"),
  f("change.cancel", "Change cancellation", "Draft, submitted or approved changes can be cancelled with an audit entry.", "Operations", "operational", "platform", "implemented", D, "core.ts changes cancel"),
  f("access.review_findings", "Access review findings", "Completing a review requires written findings and records reviewer and time.", "Audit", "operational", "maintenance", "implemented", O, "core.ts access_reviews complete"),
  f("access.review_owner_only", "Access reviews restricted to owners", "Only owners can start, complete or cancel an access review.", "Audit", "permission", "maintenance", "implemented", O, "core.ts access_reviews roles"),
  f("runbooks.library", "Runbook library", "Procedures for incident, backup, release, security and database work.", "Operations", "operational", "platform", "implemented", M, "api/m/runbooks"),
  f("runbooks.lifecycle", "Runbook lifecycle", "Runbooks move draft, active, retired; only owners and developers activate them.", "Operations", "operational", "platform", "implemented", D, "core.ts runbooks actions"),
  f("runbooks.categories", "Runbook categories", "Validated categories keep procedures organised.", "Operations", "config", "platform", "implemented", M, "core.ts runbooks fields"),
  f("issues.known_issues", "Known issues register", "Record problems with severity and description.", "Operations", "operational", "platform", "implemented", M, "api/m/issues"),
  f("issues.workaround", "Issue workarounds", "Attach a workaround to an open issue.", "Operations", "operational", "platform", "implemented", M, "core.ts issues workaround"),
  f("issues.fix_record", "Issue fix record", "Mark an issue fixed with an automatic timestamp.", "Operations", "operational", "platform", "implemented", M, "core.ts issues fix"),
  f("issues.wont_fix", "Issue wont-fix decision", "Owners and developers can close an issue as wont-fix.", "Operations", "permission", "platform", "implemented", D, "core.ts issues wont_fix"),
  f("audit.export_stepup", "Audit export step-up", "Export needs owner or auditor role plus a fresh authenticator code, and is itself audited.", "Audit", "security", "maintenance", "implemented", O, "api/audit/export"),
  f("audit.export_row_cap", "Audit export cap", "Exports are limited to the newest 5000 events.", "Audit", "security", "maintenance", "implemented", O, "api/audit/export"),
  f("security.csv_injection_guard", "CSV formula-injection guard", "Exported cells starting with =, +, - or @ are neutralised.", "Security", "security", "maintenance", "implemented", O, "lib/csv.ts"),
  f("hms.accounts.directory", "HMS account directory", "Read-only list of all HMS accounts with role, school and last sign-in.", "HMS platform", "operational", "hms", "implemented", M, "console/accounts"),
  f("hms.accounts.role_summary", "HMS role summary", "Live counts of super administrators, school administrators, teachers and viewers.", "HMS platform", "operational", "hms", "implemented", M, "console/accounts"),
  f("hms.accounts.suspension_status", "HMS suspension visibility", "Shows which HMS accounts are currently suspended.", "HMS platform", "operational", "hms", "implemented", M, "console/accounts"),
  f("hms.accounts.view_audited", "HMS account views are audited", "Viewing the account directory writes an audit event.", "Audit", "security", "maintenance", "implemented", M, "console/accounts"),
];

export const byId = (id: string) => FEATURES.find((x) => x.id === id);
const RANK: Record<Role, number> = { auditor: 0, maintenance_admin: 1, developer: 2, owner: 3 };

/** Why a control cannot be switched by this role (null = it can). */
export function toggleBlock(feature: Feature, role: Role): string | null {
  if (!feature.wired) return feature.status === "implemented" ? "Enforced in code; not a switch." : `Not switchable: ${feature.status.replace("_", " ")}.`;
  if (role === "auditor") return "Auditors are read-only.";
  if (RANK[role] < RANK[feature.minRole]) return `Requires ${feature.minRole.replace("_", " ")} or higher.`;
  return null;
}
