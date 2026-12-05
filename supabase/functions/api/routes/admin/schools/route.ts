import { NextResponse } from "../../../shim/next-server.ts";
import { requireSuperAdmin } from "../../../lib/supabase/require-super-admin.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const { data, error } = await auth.admin
      .from("schools")
      .select("id, name, code, address, phone, email, status, created_at, updated_at")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[Schools] GET failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ schools: data ?? [] });
  } catch (e: any) {
    console.error("[Schools] GET unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const address = typeof body.address === "string" ? body.address.trim() : null;
    const phone = typeof body.phone === "string" ? body.phone.trim() : null;
    const email = typeof body.email === "string" ? body.email.trim() : null;

    if (!name || !code) {
      return NextResponse.json({ error: "Name and code are required." }, { status: 400 });
    }

    const { data, error } = await auth.admin
      .from("schools")
      .insert({ name, code, address, phone, email, status: "active" })
      .select()
      .single();

    if (error) {
      console.error("[Schools] POST failed:", error.message, error.details);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ school: data }, { status: 201 });
  } catch (e: any) {
    console.error("[Schools] POST unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) return NextResponse.json({ error: "id required." }, { status: 400 });

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof body.name === "string") updates.name = body.name.trim();
    if (typeof body.code === "string") updates.code = body.code.trim();
    if (typeof body.address === "string") updates.address = body.address.trim() || null;
    if (typeof body.phone === "string") updates.phone = body.phone.trim() || null;
    if (typeof body.email === "string") updates.email = body.email.trim() || null;
    if (typeof body.status === "string") updates.status = body.status;

    const { data, error } = await auth.admin
      .from("schools")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("[Schools] PATCH failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ school: data });
  } catch (e: any) {
    console.error("[Schools] PATCH unhandled:", e?.message);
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
      .from("schools")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("[Schools] DELETE failed:", error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ message: "School deleted." });
  } catch (e: any) {
    console.error("[Schools] DELETE unhandled:", e?.message);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}