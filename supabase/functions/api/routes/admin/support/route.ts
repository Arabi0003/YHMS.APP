import { NextResponse } from "../../../shim/next-server.ts";
import { requireSuperAdmin } from "../../../lib/supabase/require-super-admin.ts";
import { logAudit } from "../../../lib/audit.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getSchoolId(admin: ReturnType<typeof import("../../../lib/supabase/admin-server.ts").getSupabaseAdminClient>): Promise<string | null> {
  const { data } = await admin.from("schools").select("id").eq("code", "YHMS-001").maybeSingle();
  return data?.id ?? null;
}

function generateRef(): string {
  const d = new Date();
  const ts = d.getFullYear().toString().slice(2) +
    String(d.getMonth() + 1).padStart(2, "0") +
    String(d.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SR-${ts}-${rand}`;
}

// GET /api/admin/support?status=&priority=&category=&search=&from=&to=&id=
export async function GET(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;
    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const priority = url.searchParams.get("priority");
    const category = url.searchParams.get("category");
    const search = url.searchParams.get("search");
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const id = url.searchParams.get("id");

    if (id) {
      const { data: req, error } = await auth.admin
        .from("support_requests")
        .select("*, support_messages(*)")
        .eq("id", id)
        .single();
      if (error) throw error;
      return NextResponse.json({ request: req });
    }

    let query = auth.admin
      .from("support_requests")
      .select("*, support_messages(id, body, is_internal, created_at, author_role)")
      .eq("school_id", schoolId)
      .order("created_at", { ascending: false })
      .limit(300);

    if (status) query = query.eq("status", status);
    if (priority) query = query.eq("priority", priority);
    if (category) query = query.eq("category", category);
    if (from) query = query.gte("created_at", from);
    if (to) query = query.lte("created_at", to);
    if (search) query = query.or(`subject.ilike.%${search}%,reference.ilike.%${search}%`);

    const { data, error } = await query;
    if (error) throw error;

    const requests = data ?? [];

    // Compute helpdesk statistics
    const stats = {
      total: requests.length,
      open: requests.filter((r) => r.status === "open").length,
      inProgress: requests.filter((r) => r.status === "in_progress").length,
      waitingUser: requests.filter((r) => r.status === "waiting_user").length,
      urgent: requests.filter((r) => r.priority === "urgent" && r.status !== "resolved" && r.status !== "closed").length,
      resolved: requests.filter((r) => r.status === "resolved" || r.status === "closed").length,
    };

    return NextResponse.json({ requests, stats });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to load support requests.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST /api/admin/support — create ticket
export async function POST(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;
    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const body = await request.json();
    const { subject, description, category, priority } = body as {
      subject: string; description: string; category?: string; priority?: string;
    };

    if (!subject || !description) {
      return NextResponse.json({ error: "Subject and description required." }, { status: 400 });
    }

    const { data, error } = await auth.admin
      .from("support_requests")
      .insert({
        school_id: schoolId,
        reference: generateRef(),
        subject,
        description,
        category: category || "general",
        priority: priority || "medium",
        submitted_by: auth.user.id,
      })
      .select("id, reference")
      .single();

    if (error) throw error;

    await logAudit({
      school_id: schoolId,
      user_id: auth.user.id,
      user_name: auth.user.email ?? "Administrator",
      module: "support",
      action: "create",
      target_type: "support_request",
      target_id: data.id,
      description: `Created support ticket ${data.reference}: "${subject}"`,
      description_ar: `تم إنشاء تذكرة دعم ${data.reference}: "${subject}"`,
      metadata: { reference: data.reference, subject, category, priority },
    });

    return NextResponse.json({ created: data });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to create request.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// PATCH /api/admin/support — update status/priority/assignment or post reply
export async function PATCH(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;
    const schoolId = await getSchoolId(auth.admin);

    const body = await request.json();
    const { id, status, priority, assignedTo, message, isInternal } = body as {
      id: string; status?: string; priority?: string; assignedTo?: string;
      message?: string; isInternal?: boolean;
    };
    if (!id) return NextResponse.json({ error: "Request id required." }, { status: 400 });

    const updates: Record<string, unknown> = {};
    if (status) {
      updates.status = status;
      if (status === "resolved") updates.resolved_at = new Date().toISOString();
    }
    if (priority) updates.priority = priority;
    if (assignedTo) updates.assigned_to = assignedTo;

    if (Object.keys(updates).length > 0) {
      const { error } = await auth.admin.from("support_requests").update(updates).eq("id", id);
      if (error) throw error;
    }

    if (message) {
      const { error: msgErr } = await auth.admin.from("support_messages").insert({
        request_id: id,
        author_id: auth.user.id,
        author_role: "admin",
        body: message,
        is_internal: isInternal ?? false,
      });
      if (msgErr) throw msgErr;
    }

    if (schoolId) {
      await logAudit({
        school_id: schoolId,
        user_id: auth.user.id,
        user_name: auth.user.email ?? "Administrator",
        module: "support",
        action: status ? "status_change" : "update",
        target_type: "support_request",
        target_id: id,
        description: status
          ? `Updated support ticket ${id} status to "${status}"`
          : `Added response to support ticket ${id}`,
        description_ar: status
          ? `تم تحديث حالة تذكرة الدعم ${id} إلى "${status}"`
          : `تم إضافة رد على تذكرة الدعم ${id}`,
        metadata: { updates, hasMessage: Boolean(message) },
      });
    }

    return NextResponse.json({ updated: id });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to update request.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}