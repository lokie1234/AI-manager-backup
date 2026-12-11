import { NextResponse } from "next/server";
import { currentRole } from "@/lib/currentRole";
import { getDb } from "@/lib/db/server";
import { InvalidResetScope, resolveResetScope, resetScopedLearningData } from "@/lib/resetLearningScope";
import { resetSectionLearningData } from "@/lib/resetSectionData";

export const runtime = "nodejs";

const RESET_CONFIRMATION = "Lovekjng123@@";
function formatSectionLabel(section: string): string {
  const match = section.match(/^section\s*(\d+)$/i);
  return match ? `Section ${match[1]}` : section;
}

export async function POST(request: Request) {
  try {
    if ((await currentRole()) !== "admin") {
      return NextResponse.json(
        { success: false, message: "Administrator access is required to reset data." },
        { status: 403 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      password?: string;
      section?: string;
      folderId?: string;
      courseId?: string;
      sectionId?: string;
    };
    const password = typeof body.password === "string" ? body.password : "";
    let requestedSection = body.section?.trim().toLowerCase() || "all";

    if (password !== RESET_CONFIRMATION) {
      return NextResponse.json(
        { success: false, message: "Incorrect confirmation passcode." },
        { status: 401 },
      );
    }

    const db = getDb();
    if (body.folderId !== undefined || body.courseId !== undefined || body.sectionId !== undefined) {
      if (![body.folderId,body.courseId,body.sectionId].every(value => typeof value === "string" && value.trim())) {
        return NextResponse.json({success:false,message:"Choose a complete folder, course and section scope."},{status:400});
      }
      const scope = await resolveResetScope(db,{folderId:body.folderId!.trim(),courseId:body.courseId!.trim(),sectionId:body.sectionId!.trim()});
      if (!scope.all) {
        await resetScopedLearningData(db,scope);
        return NextResponse.json({success:true,message:`Data for ${scope.label} was deleted from the database.`,legacySections:scope.legacySections});
      }
      // A scoped global reset must explicitly select all three hierarchy levels.
      requestedSection = "all";
    }

    if (requestedSection !== "all") {
      const { data: configuredSection, error: sectionError } = await db
        .from("section_state")
        .select("section")
        .eq("section", requestedSection)
        .maybeSingle();

      if (sectionError) throw sectionError;
      if (!configuredSection) {
        return NextResponse.json(
          { success: false, message: "The selected section does not exist." },
          { status: 400 },
        );
      }
    }

    await resetSectionLearningData(db, requestedSection);
    const resetAll = requestedSection === "all";
    const scopeLabel = resetAll ? "all sections" : formatSectionLabel(requestedSection);
    return NextResponse.json({
      success: true,
      message: `Data for ${scopeLabel} was deleted from the database.`,
      legacySections: resetAll ? ["section1","section2"] : [requestedSection],
    });
  } catch (error) {
    if (error instanceof InvalidResetScope) return NextResponse.json({success:false,message:error.message},{status:400});
    console.error("Reset data API error:", error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Unable to delete data.",
      },
      { status: 500 },
    );
  }
}
