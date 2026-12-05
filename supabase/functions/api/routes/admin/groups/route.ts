import { NextResponse } from "../../../shim/next-server.ts";
import { requireSuperAdmin } from "../../../lib/supabase/require-super-admin.ts";
import { logAudit } from "../../../lib/audit.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getSchoolId(admin: any): Promise<string | null> {
  const { data } = await admin.from("schools").select("id").eq("code", "YHMS-001").maybeSingle();
  return data?.id ?? null;
}

export async function GET(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const url = new URL(request.url);
    const groupId = url.searchParams.get("id");

    if (groupId) {
      const { data: grp, error } = await auth.admin
        .from("school_groups")
        .select("*, teacher_group_assignments(teacher_id, assignment_role, status, teachers(id, first_name, last_name))")
        .eq("id", groupId)
        .eq("school_id", schoolId)
        .is("archived_at", null)
        .single();

      if (error || !grp) return NextResponse.json({ error: "Group not found." }, { status: 404 });

      const { count: memberCount } = await auth.admin
        .from("group_memberships")
        .select("id", { count: "exact", head: true })
        .eq("group_id", groupId)
        .eq("status", "approved");

      const { data: sessions } = await auth.admin
        .from("group_sessions")
        .select("id, title, scheduled_at, status, teacher_id, meeting_link")
        .eq("group_id", groupId)
        .order("scheduled_at", { ascending: false })
        .limit(10);

      const { data: members } = await auth.admin
        .from("group_memberships")
        .select("id, member_type, member_id, status, joined_at, created_at")
        .eq("group_id", groupId)
        .order("created_at", { ascending: false });

      return NextResponse.json({ group: grp, memberCount: memberCount ?? 0, sessions: sessions ?? [], members: members ?? [] });
    }

    const { data, error } = await auth.admin
      .from("school_groups")
      .select("id, school_id, class_id, name, code, description, status, created_at, updated_at")
      .eq("school_id", schoolId)
      .is("archived_at", null)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[Groups] GET failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const groupIds = (data ?? []).map((g: any) => g.id);
    const memberCounts: Record<string, number> = {};

    if (groupIds.length > 0) {
      const { data: gm } = await auth.admin
        .from("group_memberships")
        .select("group_id")
        .in("group_id", groupIds)
        .eq("status", "approved");

      for (const m of gm ?? []) {
        memberCounts[m.group_id] = (memberCounts[m.group_id] ?? 0) + 1;
      }
    }

    return NextResponse.json({
      groups: (data ?? []).map((g: any) => ({
        ...g,
        memberCount: memberCounts[g.id] ?? 0,
      })),
    });
  } catch (e: any) {
    console.error("[Groups] GET unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const code = typeof body.code === "string" ? body.code.trim() : null;
    const description = typeof body.description === "string" ? body.description.trim() : null;

    if (!name) return NextResponse.json({ error: "Group name is required." }, { status: 400 });

    const { data, error } = await auth.admin
      .from("school_groups")
      .insert({ school_id: schoolId, name, code, description, status: "active", created_by: auth.user.id })
      .select()
      .single();

    if (error) {
      console.error("[Groups] POST failed:", error.message, error.details);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAudit({
      school_id: schoolId,
      user_id: auth.user.id,
      user_name: auth.user.email ?? "Administrator",
      module: "groups",
      action: "create",
      target_type: "group",
      target_id: data.id,
      description: `Created group "${name}" (${code || "No code"})`,
      description_ar: `\u062a\u0645 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0645\u062c\u0645\u0648\u0639\u0629 "${name}"`,
      metadata: { name, code, description },
    });

    return NextResponse.json({ group: data }, { status: 201 });
  } catch (e: any) {
    console.error("[Groups] POST unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const schoolId = await getSchoolId(auth.admin);

    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) return NextResponse.json({ error: "id required." }, { status: 400 });

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof body.name === "string") updates.name = body.name.trim();
    if (typeof body.code === "string") updates.code = body.code.trim() || null;
    if (typeof body.description === "string") updates.description = body.description.trim() || null;
    if (typeof body.status === "string") updates.status = body.status;

    const { data, error } = await auth.admin
      .from("school_groups")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("[Groups] PATCH failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (schoolId) {
      await logAudit({
        school_id: schoolId,
        user_id: auth.user.id,
        user_name: auth.user.email ?? "Administrator",
        module: "groups",
        action: "update",
        target_type: "group",
        target_id: id,
        description: `Updated group "${data.name || id}"`,
        description_ar: `\u062a\u0645 \u062a\u062d\u062f\u064a\u062b \u0627\u0644\u0645\u062c\u0645\u0648\u0639\u0629 "${data.name || id}"`,
        metadata: updates,
      });
    }

    return NextResponse.json({ group: data });
  } catch (e: any) {
    console.error("[Groups] PATCH unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const schoolId = await getSchoolId(auth.admin);

    const url = new URL(request.url);
    const id = url.searchParams.get("id") ?? "";
    if (!id) return NextResponse.json({ error: "id required." }, { status: 400 });

    const { error } = await auth.admin
      .from("school_groups")
      .update({ archived_at: new Date().toISOString(), status: "inactive" })
      .eq("id", id);

    if (error) {
      console.error("[Groups] DELETE failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (schoolId) {
      await logAudit({
        school_id: schoolId,
        user_id: auth.user.id,
        user_name: auth.user.email ?? "Administrator",
        module: "groups",
        action: "delete",
        target_type: "group",
        target_id: id,
        description: `Archived group ID ${id}`,
        description_ar: `\u062a\u0645 \u0623\u0631\u0634\u0641\u0629 \u0627\u0644\u0645\u062c\u0645\u0648\u0639\u0629 ${id}`,
      });
    }

    return NextResponse.json({ message: "Group archived." });
  } catch (e: any) {
    console.error("[Groups] DELETE unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}