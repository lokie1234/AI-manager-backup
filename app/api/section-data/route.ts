import { NextResponse } from "next/server";
import { canFacilitateSection } from "@/lib/currentRole";
import { getDb } from "@/lib/db/server";
import { isLearningSection } from "@/lib/auth/types";
import { resetSectionLearningData } from "@/lib/resetSectionData";

export const runtime = "nodejs";

// Presenters clear one built-in section before teaching another class.
export async function DELETE(request: Request) {
  try {
    const section = new URL(request.url).searchParams.get("section") ?? "";
    if (!isLearningSection(section)) return NextResponse.json({ success: false, message: "Buổi học không hợp lệ." }, { status: 400 });
    if (!await canFacilitateSection(section, undefined, request.signal)) {
      return NextResponse.json({ success: false, message: "Chỉ admin hoặc giảng viên mới được xóa dữ liệu." }, { status: 403 });
    }
    await resetSectionLearningData(getDb(), section);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Section data reset error:", error);
    return NextResponse.json({ success: false, message: "Không thể xóa dữ liệu. Vui lòng thử lại." }, { status: 500 });
  }
}
