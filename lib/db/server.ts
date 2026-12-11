import "server-only";
import pg from "pg";
import { QueryBuilder, quoteIdent, serializeValue, toDbError, type DbResult } from "./query";
import { publishRealtime } from "./realtime";
import { storageBucket } from "./storage";

// node-postgres returns bigint/numeric as strings and timestamps as Date objects.
// Match the JSON values the app has always received from the database API.
const types = {
  getTypeParser(oid: number, format?: "text" | "binary") {
    if (oid === 20 || oid === 1700) return (value: string) => Number(value);
    if (oid === 1184) return (value: string) => value.replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00");
    if (oid === 1114) return (value: string) => value.replace(" ", "T");
    return pg.types.getTypeParser(oid, format);
  },
};

type Globals = { eiuPool?: pg.Pool; eiuTableMeta?: Map<string, Promise<{ types: Map<string, string>; primaryKey: string[] }>> };
const globals = globalThis as Globals;

export function getPool() {
  if (!globals.eiuPool) {
    const connectionString = process.env.DATABASE_URL?.trim();
    if (!connectionString) throw new Error("Database is not configured. Set DATABASE_URL.");
    globals.eiuPool = new pg.Pool({
      connectionString,
      max: Number(process.env.DATABASE_POOL_SIZE) || 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      statement_timeout: 30_000,
      options: "-c TimeZone=UTC",
      types,
    });
    globals.eiuPool.on("error", error => console.error("Database pool error:", error.message));
  }
  return globals.eiuPool;
}

function tableMeta(table: string) {
  globals.eiuTableMeta ??= new Map();
  let meta = globals.eiuTableMeta.get(table);
  if (!meta) {
    meta = (async () => {
      const pool = getPool();
      const [columns, keys] = await Promise.all([
        pool.query<{ column_name: string; udt_name: string }>(
          "select column_name, udt_name from information_schema.columns where table_schema = 'public' and table_name = $1", [table]),
        pool.query<{ attname: string }>(
          `select a.attname from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey)
           where i.indrelid = $1::regclass and i.indisprimary`, [`public.${quoteIdent(table)}`]),
      ]);
      return { types: new Map(columns.rows.map(row => [row.column_name, row.udt_name])), primaryKey: keys.rows.map(row => row.attname) };
    })();
    meta.catch(() => globals.eiuTableMeta?.delete(table));
    globals.eiuTableMeta.set(table, meta);
  }
  return meta;
}

async function rpc(name: string, args: Record<string, unknown> = {}, signal?: AbortSignal): Promise<DbResult> {
  try {
    signal?.throwIfAborted();
    const pool = getPool();
    const definition = await pool.query<{ retset: boolean; rettype: string; argnames: string[] | null; argtypes: string[] }>(
      `select p.proretset as retset, t.typname as rettype, p.proargnames as argnames,
              array(select format_type(oid, null) from unnest(p.proargtypes) oid) as argtypes
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_type t on t.oid = p.prorettype
       where n.nspname = 'public' and p.proname = $1 limit 1`, [name]);
    const fn = definition.rows[0];
    if (!fn) return { data: null, error: { code: "PGRST202", message: `Function ${name} not found`, details: null, hint: null }, count: null, status: 404 };
    const params: unknown[] = [];
    const named = Object.entries(args).filter(([, value]) => value !== undefined).map(([key, value]) => {
      const index = fn.argnames?.indexOf(key) ?? -1;
      const type = (fn.argtypes[index] ?? "").replace(/^extensions\./, "");
      params.push(serializeValue(value, type.startsWith("vector") ? "vector" : type));
      return `${quoteIdent(key)} => $${params.length}`;
    });
    const call = `public.${quoteIdent(name)}(${named.join(", ")})`;
    const tableLike = fn.retset || fn.rettype === "record";
    const result = await pool.query(tableLike ? `select * from ${call}` : `select ${call} as value`, params);
    return { data: tableLike ? result.rows : result.rows[0]?.value ?? null, error: null, count: null, status: 200 };
  } catch (error) {
    return { data: null, error: toDbError(error), count: null, status: 400 };
  }
}

type Channel = { topic: string; httpSend: (event: string, payload?: Record<string, unknown>, options?: { timeout?: number }) => Promise<{ success: true } | { success: false; error: unknown }> };

export type Db = ReturnType<typeof createDb>;

function createDb(signal?: AbortSignal) {
  return {
    from: (table: string) => new QueryBuilder(getPool(), table, tableMeta, signal),
    rpc: (name: string, args?: Record<string, unknown>) => rpc(name, args, signal),
    storage: { from: storageBucket },
    channel: (topic: string): Channel => ({
      topic,
      async httpSend(event, payload = {}) {
        try { await publishRealtime(topic, event, payload); return { success: true }; }
        catch (error) { return { success: false, error }; }
      },
    }),
    removeChannel: async (channel: Channel) => { void channel; return "ok" as const; },
  };
}

let shared: Db | null = null;
const scoped = new WeakMap<AbortSignal, Db>();

/** Server-side database access; queries started after `signal` aborts fail fast. */
export function getDb(signal?: AbortSignal): Db {
  getPool();
  if (!signal) return shared ??= createDb();
  let db = scoped.get(signal);
  if (!db) { db = createDb(signal); scoped.set(signal, db); }
  return db;
}
