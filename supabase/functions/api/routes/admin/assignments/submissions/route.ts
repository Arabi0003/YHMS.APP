import { NextResponse } from "../../../../shim/next-server.ts";
import { requireSuperAdmin } from "../../../../lib/supabase/require-super-admin.ts";
import { logAudit } from "../../../../lib/audit.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getSchoolId(admin: ReturnType<typeof import("../../../../lib/supabase/admin-server.ts").getSupabaseAdminClient>): Promise<string | null> {
  const { data } = await admin.from("schools").select("id").eq("code", "YHMS-001").maybeSingle();
  return data?.id ?? null;
}

// GET /api/admin/assignments/submissions?assignmentId=&studentId=&status=
export async function GET(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;
    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const url = new URL(request.url);
    const assignmentId = url.searchParams.get("assignmentId");
    const studentId = url.searchParams.get("studentId");
    const status = url.searchParams.get("status");

    let query = auth.admin
      .from("assignment_submissions")
      .select("*, students(id, first_name, last_name, admission_number), assignments(id, title, category, due_date, surah_name_ar, surah_name_en), assignment_assessments(*)")
      .eq("school_id", schoolId)
      .order("updated_at", { ascending: false });

    if (assignmentId) query = query.eq("assignment_id", assignmentId);
    if (studentId) query = query.eq("student_id", studentId);
    if (status) query = query.eq("status", status);

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({ submissions: data ?? [] });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to load submissions.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST /api/admin/assignments/submissions — Submit student work or batch initialize submissions
export async function POST(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;
    const schoolId = await getSchoolId(auth.admin);
    if (!schoolId) return NextResponse.json({ error: "School not found." }, { status: 404 });

    const body = await request.json();
    const {
      assignment_id, student_id, status,
      surah_number, ayah_start, ayah_end,
      repetitions_completed, student_notes, audio_url
    } = body;

    if (!assignment_id || !student_id) {
      return NextResponse.json({ error: "assignment_id and student_id are required." }, { status: 400 });
    }

    const { data: submission, error } = await auth.admin
      .from("assignment_submissions")
      .upsert(
        {
          school_id: schoolId,
          assignment_id,
          student_id,
          status: status || "submitted",
          surah_number: surah_number || null,
          ayah_start: ayah_start || null,
          ayah_end: ayah_end || null,
          repetitions_completed: repetitions_completed || 0,
          student_notes: student_notes || null,
          audio_url: audio_url || null,
          submitted_at: new Date().toISOString(),
        },
        { onConflict: "assignment_id,student_id" }
      )
      .select()
      .single();

    if (error) throw error;

    await logAudit({
      school_id: schoolId,
      user_id: auth.user.id,
      user_name: auth.user.email ?? "Administrator",
      module: "assignments",
      action: "update",
      target_type: "submission",
      target_id: submission.id,
      description: `Submission recorded for assignment ${assignment_id} by student ${student_id}`,
      description_ar: `تم تسجيل تسليم الواجب للسيّد/السيّدة ${student_id}`,
      metadata: { submissionId: submission.id, assignment_id, student_id, status },
    });

    return NextResponse.json({ submission });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to submit assignment.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// PATCH /api/admin/assignments/submissions — Record Teacher Assessment / Grade
export async function PATCH(request: Request) {
  try {
    const auth = await requireSuperAdmin();
    if (!auth.ok) return auth.response;
    const schoolId = await getSchoolId(auth.admin);

    const body = await request.json();
    const {
      submission_id, result, grade_level,
      memorisation_accuracy, fluency_score, tajweed_score, makharij_score, overall_score,
      omitted_verses_count, substituted_words_count, hesitations_count,
      written_feedback, audio_feedback_url
    } = body;

    if (!submission_id || !result) {
      return NextResponse.json({ error: "submission_id and result are required." }, { status: 400 });
    }

    // 1. Map result to submission status
    let newSubStatus = "reviewed";
    if (result === "passed") newSubStatus = "passed";
    else if (result === "needs_improvement") newSubStatus = "needs_improvement";
    else if (result === "repeat_required") newSubStatus = "resubmission_required";

    const { error: subErr } = await auth.admin
      .from("assignment_submissions")
      .update({ status: newSubStatus })
      .eq("id", submission_id);

    if (subErr) throw subErr;

    // 2. Insert or update Assessment Record
    const { data: assessment, error: assessErr } = await auth.admin
      .from("assignment_assessments")
      .insert({
        submission_id,
        evaluator_user_id: auth.user.id,
        memorisation_accuracy: memorisation_accuracy ?? null,
        fluency_score: fluency_score ?? null,
        tajweed_score: tajweed_score ?? null,
        makharij_score: makharij_score ?? null,
        overall_score: overall_score ?? null,
        omitted_verses_count: omitted_verses_count ?? 0,
        substituted_words_count: substituted_words_count ?? 0,
        hesitations_count: hesitations_count ?? 0,
        result,
        grade_level: grade_level || null,
        written_feedback: written_feedback || null,
        audio_feedback_url: audio_feedback_url || null,
      })
      .select()
      .single();

    if (assessErr) throw assessErr;

    if (schoolId) {
      await logAudit({
        school_id: schoolId,
        user_id: auth.user.id,
        user_name: auth.user.email ?? "Administrator",
        module: "assignments",
        action: "update",
        target_type: "assessment",
        target_id: assessment.id,
        description: `Assessed submission ${submission_id} with result: ${result}`,
        description_ar: `تم تقييم تسليم الواجب بنتيجة: ${result}`,
        metadata: { submission_id, result, overall_score },
      });
    }

    return NextResponse.json({ assessment, submissionStatus: newSubStatus });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to record assessment.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}