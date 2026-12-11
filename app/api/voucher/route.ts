import { NextResponse } from "next/server";
import { currentUserAccess } from "@/lib/auth/currentUser";
import { isValidEmail, normalizeEmail } from "@/lib/auth/types";
import { getDb } from "@/lib/db/server";

// Placeholder emails are generated for passcode logins that did not collect one.
const visibleEmail = (email: string) => (email.endsWith("@passcode.eiu") ? "" : email);

export async function GET(request: Request) {
  const access = await currentUserAccess(request.signal);
  if (!access?.isActive) return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });
  const name = access.learnerIdentity?.name || access.displayName || "";
  return NextResponse.json({ success: true, name: /^Learner [0-9a-f]{6}$/i.test(name) ? "" : name, email: visibleEmail(access.email || "") }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const access = await currentUserAccess(request.signal);
    if (!access?.isActive) return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const name = String(body.name ?? "").trim();
    if (!name || name.length > 80) return NextResponse.json({ success: false, message: "Vui lòng nhập họ tên (tối đa 80 ký tự)." }, { status: 400 });
    if (!isValidEmail(body.email) || String(body.email).length > 100) return NextResponse.json({ success: false, message: "Email không hợp lệ." }, { status: 400 });
    const { error } = await getDb().from("voucher_registrations").insert({ name, email: normalizeEmail(body.email), session_id: access.learnerIdentity?.sessionId || access.authUserId });
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Voucher registration error:", error);
    return NextResponse.json({ success: false, message: "Không thể ghi nhận thông tin. Vui lòng thử lại." }, { status: 500 });
  }
}
