import { redirect } from "next/navigation";
import AdminReports from "@/components/admin/AdminReports";
import { requireAdminAccess } from "@/lib/auth/currentUser";

export const metadata = { title: "EIU · Báo cáo" };

export default async function AdminReportsPage() {
  if (!(await requireAdminAccess())) redirect("/");
  return <AdminReports />;
}
