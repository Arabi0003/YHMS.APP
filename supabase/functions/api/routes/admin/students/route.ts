import { NextResponse } from "../../../shim/next-server.ts";
import { requireSuperAdmin } from "../../../lib/supabase/require-super-admin.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getSchoolId(admin: any): Promise<string | null> {
  const { data } = await admin.from("schools").select("id").eq("code", "YHMS-001").maybeSingle();
  return data?.id ?? null;
}

export async function GET() {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const { data, error } = await auth.admin
      .from("students")
      .select("id, first_name, last_name, admission_number, status")
      .eq("school_id", schoolId)
      .is("archived_at", null)
      .order("first_name", { ascending: true });

    if (error) throw error;

    return NextResponse.json({ students: data ?? [] });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to load students." }, { status: 500 });
  }
}