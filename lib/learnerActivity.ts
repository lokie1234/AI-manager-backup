import "server-only";
import { getDb } from "@/lib/db/server";
import type { LearnerIdentity } from "./learningIdentity";

export async function recordLearnerActivity(identity: LearnerIdentity, action: "IDEA_SUBMITTED" | "SHOWCASE_SUBMITTED" | "QUIZ_COMPLETED" | "FEEDBACK_SUBMITTED", section: string, recordId: string | number) {
  const { error } = await getDb().from("access_audit_logs").insert({ action, actor_email: identity.email, details: { ...identity, section, recordId } });
  if (error) throw error;
}
