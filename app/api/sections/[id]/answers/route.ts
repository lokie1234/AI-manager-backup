import { NextResponse } from "next/server";
import { currentUserAccess } from "@/lib/auth/currentUser";
import { getDb } from "@/lib/db/server";
import { readSectionTermination } from "@/lib/sectionTermination";

// Short free-text answers to a slide question, shown live to the whole class (same store as the showcase).
type Context = { params: Promise<{ id: string }> };
type Row = { id: string | number; created_at: string; details: { name?: string; answer?: string; anonymous?: boolean } };
const item = (row: Row) => ({ id: String(row.id), name: row.details.anonymous ? "Ẩn danh" : row.details.name || "Học viên", answer: row.details.answer || "", sharedAt: row.created_at });
// Optional per-slide board key so several answer boards in one section keep separate walls.
const boardKey = (value: unknown) => typeof value === "string" && /^[a-z0-9-]{1,60}$/.test(value) ? value : undefined;

async function resolve(request: Request, context: Context) {
  const [{ id: sectionId }, access] = await Promise.all([context.params, currentUserAccess(request.signal)]);
  const section = access?.sections.find(section => section.id === sectionId);
  const course = access?.courses.find(course => course.id === section?.courseId);
  if (!access?.isActive || !section || !course || (!access.isAdmin && (section.hidden || course.hidden))) return null;
  return { access, section, course };
}

export async function GET(request: Request, context: Context) {
  try {
    const scope = await resolve(request, context);
    if (!scope) return NextResponse.json({ message: "Bạn không có quyền xem câu trả lời của section này." }, { status: 403 });
    const termination = await readSectionTermination(scope.course.id, scope.section.id, request.signal);
    const board = boardKey(new URL(request.url).searchParams.get("board"));
    let query = getDb(request.signal).from("access_audit_logs")
      .select("id, created_at, details").eq("action", "SLIDE_ANSWER_SUBMITTED")
      .contains("details", { courseId: scope.course.id, sectionId: scope.section.id, ...(board && { board }) });
    if (termination) query = query.gt("id", termination.id);
    const { data, error } = await query.order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    return NextResponse.json({ success: true, items: (data as Row[]).map(item) }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("Section answers GET:", error);
    return NextResponse.json({ message: "Không thể tải câu trả lời. Vui lòng thử lại." }, { status: 500 });
  }
}

export async function POST(request: Request, context: Context) {
  try {
    const scope = await resolve(request, context);
    if (!scope) return NextResponse.json({ message: "Bạn không có quyền gửi câu trả lời vào section này." }, { status: 403 });
    const { access, course, section } = scope;
    if (access.isAdmin || section.canFacilitate) return NextResponse.json({ message: "Hãy dùng phiên học viên để gửi câu trả lời." }, { status: 403 });
    const body = await request.json();
    if (body.website) return NextResponse.json({ success: true });
    const answer = typeof body.answer === "string" ? body.answer.trim().replace(/\s+/g, " ") : "";
    if (!answer || answer.length > 280) return NextResponse.json({ message: "Viết câu trả lời ngắn, tối đa 280 ký tự." }, { status: 400 });
    const identity = access.learnerIdentity || { sessionId: access.authUserId, name: access.displayName, email: access.email, information: {} };
    const { data, error } = await getDb(request.signal).from("access_audit_logs").insert({
      action: "SLIDE_ANSWER_SUBMITTED", actor_email: identity.email, course_id: course.id,
      details: { ...identity, courseId: course.id, courseTitle: course.title, folderGroupId: course.folderGroupId, folderGroupName: course.folderGroupName, sectionId: section.id, sectionTitle: section.title, section: section.sectionKey, answer, board: boardKey(body.board), anonymous: body.anonymous === true || undefined },
    }).select("id, created_at, details").single();
    if (error) throw error;
    return NextResponse.json({ success: true, item: item(data as Row) });
  } catch (error) {
    console.error("Section answers POST:", error);
    return NextResponse.json({ message: "Không thể lưu câu trả lời. Vui lòng thử lại." }, { status: 500 });
  }
}
