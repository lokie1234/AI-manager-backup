import "server-only";
import { getDb } from "@/lib/db/server";

type Row = Record<string, unknown>;
type TrashedRow = { table: string; row: Row };
type Db = ReturnType<typeof getDb>;

export const TRASH_DAYS = 30;
const LEARNING_ACTIONS = ["PASSCODE_LOGIN", "SECTION_OPENED", "IDEA_SUBMITTED", "SHOWCASE_SUBMITTED", "QUIZ_COMPLETED", "FEEDBACK_SUBMITTED"];
const ROW_TABLES = ["ideas", "showcase_items", "quiz_results", "feedback", "voucher_registrations"];
const SUBMISSION_TABLES = ["ideas", "showcase_items", "quiz_results", "feedback"];
// Primary key used to delete each stored row.
const KEYS: Record<string, string> = { learner_profiles: "email", access_audit_logs: "id" };
const keyOf = (table: string) => KEYS[table] || "id";

function rowsOf(result: { data: unknown; error: unknown }) {
  if (result.error) throw result.error;
  return (result.data ?? []) as Row[];
}

/** Finds every stored row behind one report entry. A learner entry covers its login session and section submissions. */
async function rowsFor(db: Db, item: Row): Promise<TrashedRow[]> {
  const kind = String(item.kind || ""), id = String(item.id || "");
  const tag = (table: string) => (rows: Row[]) => rows.map(row => ({ table, row }));
  if (ROW_TABLES.includes(kind) && id) return tag(kind)(rowsOf(await db.from(kind).select("*").eq("id", id)));
  if (kind === "audit" && /^\d+$/.test(id)) return tag("access_audit_logs")(rowsOf(await db.from("access_audit_logs").select("*").eq("id", Number(id)).in("action", LEARNING_ACTIONS)));
  if (kind !== "learner") return [];
  const sessionId = String(item.sessionId || ""), email = String(item.email || ""), section = String(item.section || "");
  const found: TrashedRow[] = [];
  if (sessionId) found.push(...tag("access_audit_logs")(rowsOf(await db.from("access_audit_logs").select("*").in("action", LEARNING_ACTIONS).eq("details->>sessionId", sessionId))));
  if (email) {
    found.push(...tag("learner_profiles")(rowsOf(await db.from("learner_profiles").select("*").eq("email", email))));
    if (section) for (const table of SUBMISSION_TABLES) found.push(...tag(table)(rowsOf(await db.from(table).select("*").eq("email", email).eq("section", section))));
  }
  return found;
}

/** Copies each entry's rows to the trash, then deletes them. */
export async function trashReportItems(items: Row[]) {
  const db = getDb();
  for (const item of items) {
    const rows = await rowsFor(db, item);
    if (!rows.length) continue;
    rowsOf(await db.from("report_trash").insert({ label: String(item.label || "").slice(0, 300), rows }));
    for (const { table, row } of rows) rowsOf(await db.from(table).delete().eq(keyOf(table), row[keyOf(table)]));
  }
}

export async function listReportTrash() {
  const db = getDb();
  rowsOf(await db.from("report_trash").delete().lt("deleted_at", new Date(Date.now() - TRASH_DAYS * 86_400_000).toISOString()));
  return rowsOf(await db.from("report_trash").select("id,label,rows,deleted_at").order("deleted_at", { ascending: false }).limit(1000)).map(entry => {
    const deletedAt = new Date(entry.deleted_at as string | Date);
    return { id: String(entry.id), label: String(entry.label || ""), count: Array.isArray(entry.rows) ? entry.rows.length : 0, deletedAt: deletedAt.toISOString(),
      daysLeft: Math.max(0, Math.ceil(TRASH_DAYS - (Date.now() - deletedAt.getTime()) / 86_400_000)) };
  });
}

/** Puts trashed rows back; rows that already exist again are left as they are. */
export async function restoreReportTrash(ids: string[]) {
  const db = getDb();
  for (const id of ids.filter(value => /^\d+$/.test(value))) {
    const [entry] = rowsOf(await db.from("report_trash").select("*").eq("id", Number(id)));
    if (!entry) continue;
    for (const { table, row } of entry.rows as TrashedRow[]) {
      if (table === "access_audit_logs") {
        // Identity ids cannot be inserted explicitly; the restored log gets a new id.
        const { id: _id, ...rest } = row;
        void _id;
        rowsOf(await db.from(table).insert(rest));
      } else rowsOf(await db.from(table).upsert(row, { ignoreDuplicates: true }));
    }
    rowsOf(await db.from("report_trash").delete().eq("id", Number(id)));
  }
}

export async function purgeReportTrash(ids: string[]) {
  const numeric = ids.filter(value => /^\d+$/.test(value)).map(Number);
  if (numeric.length) rowsOf(await getDb().from("report_trash").delete().in("id", numeric));
}
