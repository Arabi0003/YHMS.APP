import { NextRequest, NextResponse } from "../../../shim/next-server.ts";
import { requireSuperAdmin } from "../../../lib/supabase/require-super-admin.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ── Helpers ────────────────────────────────────────────────────────── */

async function countActiveAdmins(admin: any): Promise<number> {
  const { count } = await admin
    .from("administrator_profiles")
    .select("user_id", { count: "exact", head: true })
    .eq("status", "active");
  return count ?? 0;
}

async function logAudit(
  admin: any,
  actorId: string,
  targetId: string,
  action: string,
  details: Record<string, unknown>,
) {
  await admin.from("administrator_audit_logs").insert({
    actor_user_id: actorId,
    target_user_id: targetId,
    action,
    details,
  });
}

/* ── GET — List administrators ──────────────────────────────────────── */

export async function GET(req: NextRequest) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const schoolId = searchParams.get("schoolId");

    let query = auth.admin
      .from("administrator_profiles")
      .select("user_id, display_name, status, suspended_until, must_change_password, notes, created_by, created_at, updated_at")
      .order("created_at", { ascending: false });

    const { data: profiles, error } = await query;

    if (error) {
      return NextResponse.json(
        { error: "Unable to load administrators.", detail: error.message },
        { status: 500 },
      );
    }

    const userIds = (profiles ?? []).map((p: any) => p.user_id);

    const emailMap = new Map<string, string>();
    for (const uid of userIds) {
      try {
        const { data } = await auth.admin.auth.admin.getUserById(uid);
        if (data?.user?.email) emailMap.set(uid, data.user.email);
      } catch {
        // Skip user fetch errors
      }
    }

    let rolesMap = new Map<string, { role: string; school_id: string | null }>();
    if (userIds.length > 0) {
      const { data: roleRows } = await auth.admin
        .from("user_roles")
        .select("user_id, role, school_id")
        .in("user_id", userIds);

      (roleRows || []).forEach((r: any) => {
        rolesMap.set(r.user_id, { role: r.role, school_id: r.school_id });
      });
    }

    let permRows: any[] = [];
    if (userIds.length > 0) {
      const { data } = await auth.admin
        .from("administrator_permissions")
        .select("administrator_user_id, permission_key, school_id")
        .in("administrator_user_id", userIds);
      permRows = data ?? [];
    }

    let filteredAdmins = (profiles ?? []).map((p: any) => {
      const rInfo = rolesMap.get(p.user_id);
      return {
        ...p,
        email: emailMap.get(p.user_id) ?? null,
        role: rInfo?.role || "school_admin",
        school_id: rInfo?.school_id || null,
        permissions: permRows.filter((r: any) => r.administrator_user_id === p.user_id),
      };
    });

    if (schoolId) {
      filteredAdmins = filteredAdmins.filter(
        (a: any) => a.school_id === schoolId || a.role === "super_admin"
      );
    }

    return NextResponse.json({ administrators: filteredAdmins });
  } catch (e: any) {
    return NextResponse.json(
      { error: "Internal server error.", detail: e?.message },
      { status: 500 },
    );
  }
}

/* ── POST — Create administrator ────────────────────────────────────── */

export async function POST(request: Request) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const displayName = typeof input.displayName === "string" ? input.displayName.trim() : "";
  const password = typeof input.temporaryPassword === "string" ? input.temporaryPassword : "";
  const targetSchoolId = typeof input.schoolId === "string" && input.schoolId ? input.schoolId : null;
  const requestedRole = typeof input.role === "string" && ["super_admin", "school_admin"].includes(input.role) ? input.role : (targetSchoolId ? "school_admin" : "super_admin");
  const permissions = Array.isArray(input.permissions)
    ? input.permissions.filter((p): p is string => typeof p === "string")
    : [];

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "A valid email is required." }, { status: 400 });
  }

  if (!displayName) {
    return NextResponse.json({ error: "Display name is required." }, { status: 400 });
  }

  if (password.length < 12) {
    return NextResponse.json({ error: "Temporary password must be at least 12 characters." }, { status: 400 });
  }

  // 1. Create auth user
  const { data: created, error: createError } = await auth.admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });

  if (createError || !created.user) {
    return NextResponse.json(
      { error: createError?.message || "Unable to create auth user." },
      { status: 400 },
    );
  }

  const userId = created.user.id;

  // 2. Insert administrator profile
  const { error: profileError } = await auth.admin
    .from("administrator_profiles")
    .insert({
      user_id: userId,
      display_name: displayName,
      status: "active",
      must_change_password: true,
      created_by: auth.user.id,
    });

  if (profileError) {
    await auth.admin.auth.admin.deleteUser(userId);
    return NextResponse.json({ error: "Profile creation failed; account rolled back." }, { status: 500 });
  }

  // 3. Assign user role (super_admin or school_admin)
  const roleRow: Record<string, unknown> = {
    user_id: userId,
    role: requestedRole,
    school_id: targetSchoolId,
  };

  const { error: roleError } = await auth.admin.from("user_roles").insert(roleRow);

  if (roleError) {
    await auth.admin.auth.admin.deleteUser(userId);
    return NextResponse.json({ error: "Role assignment failed; account rolled back." }, { status: 500 });
  }

  // 4. Assign scoped permissions if provided
  if (permissions.length > 0) {
    const permRows = permissions.map((pk) => ({
      administrator_user_id: userId,
      permission_key: pk,
      school_id: targetSchoolId,
      granted_by: auth.user.id,
    }));
    await auth.admin.from("administrator_permissions").insert(permRows);
  }

  // 5. Log audit
  await logAudit(auth.admin, auth.user.id, userId, "administrator.created", {
    email,
    display_name: displayName,
    role: requestedRole,
    school_id: targetSchoolId,
  });

  return NextResponse.json(
    {
      administrator: {
        user_id: userId,
        email,
        display_name: displayName,
        role: requestedRole,
        school_id: targetSchoolId,
        status: "active",
      },
      message: "Administrator created successfully.",
    },
    { status: 201 },
  );
}

/* ── PATCH — Update administrator ───────────────────────────────────── */

export async function PATCH(request: Request) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const userId = typeof input.userId === "string" ? input.userId : "";
  const action = typeof input.action === "string" ? input.action : "";

  if (!userId || !action) {
    return NextResponse.json({ error: "userId and action are required." }, { status: 400 });
  }

  const now = new Date().toISOString();

  switch (action) {
    case "update_profile": {
      const displayName = typeof input.displayName === "string" ? input.displayName.trim() : undefined;
      const updates: Record<string, unknown> = { updated_at: now };
      if (displayName) updates.display_name = displayName;

      await auth.admin.from("administrator_profiles").update(updates).eq("user_id", userId);
      return NextResponse.json({ message: "Profile updated." });
    }

    case "activate": {
      await auth.admin
        .from("administrator_profiles")
        .update({ status: "active", suspended_until: null, updated_at: now })
        .eq("user_id", userId);
      return NextResponse.json({ message: "Administrator activated." });
    }

    case "deactivate": {
      if (userId === auth.user.id) {
        return NextResponse.json({ error: "Cannot deactivate your own account." }, { status: 403 });
      }
      await auth.admin
        .from("administrator_profiles")
        .update({ status: "disabled", updated_at: now })
        .eq("user_id", userId);
      return NextResponse.json({ message: "Administrator deactivated." });
    }

    default:
      return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }
}

/* ── DELETE — Delete administrator ──────────────────────────────────── */

export async function DELETE(request: Request) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const userId = url.searchParams.get("userId") ?? "";

  if (!userId) {
    return NextResponse.json({ error: "userId query parameter is required." }, { status: 400 });
  }

  if (userId === auth.user.id) {
    return NextResponse.json({ error: "Cannot delete your own account." }, { status: 403 });
  }

  const activeCount = await countActiveAdmins(auth.admin);
  if (activeCount <= 1) {
    return NextResponse.json({ error: "Cannot delete the last active administrator." }, { status: 403 });
  }

  await auth.admin.auth.admin.deleteUser(userId);
  return NextResponse.json({ message: "Administrator permanently deleted." });
}