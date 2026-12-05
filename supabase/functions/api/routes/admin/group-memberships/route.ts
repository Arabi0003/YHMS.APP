import { NextResponse } from "../../../shim/next-server.ts";
import { requireSuperAdmin } from "../../../lib/supabase/require-super-admin.ts";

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

    const url = new URL(request.url);
    const groupId = url.searchParams.get("groupId");
    if (!groupId) return NextResponse.json({ error: "groupId required." }, { status: 400 });

    const { data, error } = await auth.admin
      .from("group_memberships")
      .select("id, member_type, member_id, status, joined_at, created_at, notes")
      .eq("group_id", groupId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[Memberships] GET failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ memberships: data ?? [] });
  } catch (e: any) {
    console.error("[Memberships] GET unhandled:", e?.message);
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
    const groupId = typeof body.groupId === "string" ? body.groupId : "";
    const memberType = typeof body.memberType === "string" ? body.memberType : "";
    const memberId = typeof body.memberId === "string" ? body.memberId : "";
    const autoApprove = body.autoApprove !== false;

    if (!groupId || !memberType || !memberId) {
      return NextResponse.json({ error: "groupId, memberType, and memberId are required." }, { status: 400 });
    }

    if (!["parent", "student", "teacher"].includes(memberType)) {
      return NextResponse.json({ error: "memberType must be parent, student, or teacher." }, { status: 400 });
    }

    const { data, error } = await auth.admin
      .from("group_memberships")
      .insert({
        school_id: schoolId,
        group_id: groupId,
        member_type: memberType,
        member_id: memberId,
        status: autoApprove ? "approved" : "pending",
        approved_by: autoApprove ? auth.user.id : null,
        joined_at: autoApprove ? new Date().toISOString() : null,
      })
      .select()
      .single();

    if (error) {
      console.error("[Memberships] POST failed:", error.message, error.details);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ membership: data }, { status: 201 });
  } catch (e: any) {
    console.error("[Memberships] POST unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";
    const status = typeof body.status === "string" ? body.status : "";

    if (!id || !status) return NextResponse.json({ error: "id and status required." }, { status: 400 });
    if (!["approved", "rejected", "removed"].includes(status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    const updates: Record<string, unknown> = { status };
    if (status === "approved") {
      updates.approved_by = auth.user.id;
      updates.joined_at = new Date().toISOString();
    }

    const { data, error } = await auth.admin
      .from("group_memberships")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("[Memberships] PATCH failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ membership: data });
  } catch (e: any) {
    console.error("[Memberships] PATCH unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const url = new URL(request.url);
    const id = url.searchParams.get("id") ?? "";
    if (!id) return NextResponse.json({ error: "id required." }, { status: 400 });

    const { error } = await auth.admin
      .from("group_memberships")
      .update({ status: "removed" })
      .eq("id", id);

    if (error) {
      console.error("[Memberships] DELETE failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ message: "Membership removed." });
  } catch (e: any) {
    console.error("[Memberships] DELETE unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}