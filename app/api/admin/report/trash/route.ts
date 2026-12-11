import { currentRole } from "@/lib/currentRole";
import { listReportTrash, purgeReportTrash, restoreReportTrash } from "@/lib/reportTrash";

export const runtime = "nodejs";

const forbidden = () => Response.json({ success: false, message: "Chỉ admin mới có quyền." }, { status: 403 });

export async function GET() {
  if ((await currentRole()) !== "admin") return forbidden();
  try {
    return Response.json({ success: true, entries: await listReportTrash() }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("Report trash error:", error);
    return Response.json({ success: false, message: "Không tải được thùng rác." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if ((await currentRole()) !== "admin") return forbidden();
  try {
    const body = await request.json().catch(() => ({})) as { action?: string; ids?: unknown };
    const ids = Array.isArray(body.ids) ? body.ids.map(String).slice(0, 500) : [];
    if (!ids.length) return Response.json({ success: false, message: "Chưa chọn mục nào." }, { status: 400 });
    if (body.action === "restore") await restoreReportTrash(ids);
    else if (body.action === "purge") await purgeReportTrash(ids);
    else return Response.json({ success: false, message: "Thao tác không hợp lệ." }, { status: 400 });
    return Response.json({ success: true });
  } catch (error) {
    console.error("Report trash action error:", error);
    return Response.json({ success: false, message: "Không thực hiện được thao tác." }, { status: 500 });
  }
}
