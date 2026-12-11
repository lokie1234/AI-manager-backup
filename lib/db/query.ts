import "server-only";
import type { Pool, QueryResultRow } from "pg";

// A PostgREST-style query builder over node-postgres. It implements the subset of
// the former Supabase client API used by this app so call sites keep the same
// `{ data, error, count }` results and never throw for database errors.

export type DbError = { message: string; code: string; details: string | null; hint: string | null };
// Rows are untyped like the former client; call sites narrow them.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DbResult<T = any> = { data: T; error: DbError | null; count: number | null; status: number };

type TableMeta = { types: Map<string, string>; primaryKey: string[] };
type Condition = { sql: (bind: (value: unknown) => string) => string };
type Mode = "select" | "insert" | "upsert" | "update" | "delete";

const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;
const OPERATORS: Record<string, string> = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=", like: "like", ilike: "ilike" };

export function quoteIdent(name: string) {
  if (!IDENT.test(name)) throw new Error(`Invalid identifier: ${name}`);
  return `"${name}"`;
}

/** Accepts `col`, `col->key` and `col->>key` paths. */
function columnSql(path: string) {
  const parts = path.trim().split(/(->>?)/);
  let sql = quoteIdent(parts[0]);
  for (let index = 1; index < parts.length; index += 2) {
    const key = parts[index + 1];
    if (!key || !IDENT.test(key)) throw new Error(`Invalid column path: ${path}`);
    sql += `${parts[index]}'${key}'`;
  }
  return sql;
}

function selectSql(columns: string) {
  const list = columns.split(",").map(item => item.trim()).filter(Boolean);
  if (!list.length || list.includes("*")) return "*";
  return list.map(item => {
    const [alias, path] = item.includes(":") ? item.split(":", 2) : [item.split(/->>?/).at(-1)!, item];
    const sql = columnSql(path);
    return sql === quoteIdent(alias.trim()) ? sql : `${sql} as ${quoteIdent(alias.trim())}`;
  }).join(", ");
}

export function toDbError(error: unknown): DbError {
  const value = error as { message?: string; code?: string; detail?: string; hint?: string; name?: string };
  return {
    message: value?.name === "AbortError" ? `AbortError: ${value.message}` : String(value?.message ?? error),
    code: String(value?.code ?? ""),
    details: value?.detail ?? null,
    hint: value?.hint ?? null,
  };
}

/** Converts a JS value to the parameter form expected by a column of the given type. */
export function serializeValue(value: unknown, type?: string) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (type === "json" || type === "jsonb") return JSON.stringify(value);
  if (type === "vector" && Array.isArray(value)) return JSON.stringify(value);
  if (typeof value === "object" && !Array.isArray(value)) return JSON.stringify(value);
  return value;
}

function filterValue(value: unknown) {
  return value instanceof Date ? value.toISOString() : value;
}

/** Parses PostgREST logic strings such as `a.eq.1,and(b.eq.2,c.lt.3)`. */
function parseLogic(text: string, joiner: "and" | "or"): Condition {
  const items: string[] = [];
  let depth = 0, start = 0;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === "(") depth++;
    else if (char === ")") depth--;
    else if (char === "," && depth === 0) { items.push(text.slice(start, index)); start = index + 1; }
  }
  items.push(text.slice(start));
  const conditions = items.map(item => item.trim()).filter(Boolean).map(item => {
    const nested = /^(not\.)?(and|or)\(([\s\S]*)\)$/.exec(item);
    if (nested) {
      const inner = parseLogic(nested[3], nested[2] as "and" | "or");
      return nested[1] ? { sql: (bind: (value: unknown) => string) => `not (${inner.sql(bind)})` } : inner;
    }
    const [column, ...rest] = item.split(".");
    let operator = rest.shift() ?? "";
    let negate = false;
    if (operator === "not") { negate = true; operator = rest.shift() ?? ""; }
    const raw = rest.join(".");
    const condition = operatorCondition(column, operator, operator === "in" ? raw.replace(/^\(|\)$/g, "").split(",").map(value => value.replace(/^"|"$/g, "")) : parseLiteral(operator, raw));
    return negate ? { sql: (bind: (value: unknown) => string) => `not (${condition.sql(bind)})` } : condition;
  });
  return { sql: bind => conditions.length ? `(${conditions.map(condition => condition.sql(bind)).join(` ${joiner} `)})` : "true" };
}

function parseLiteral(operator: string, raw: string) {
  if (operator !== "is") return raw.replace(/^"|"$/g, "");
  return raw === "null" ? null : raw === "true" ? true : raw === "false" ? false : raw;
}

function operatorCondition(column: string, operator: string, value: unknown): Condition {
  const target = columnSql(column);
  if (operator in OPERATORS) return { sql: bind => `${target} ${OPERATORS[operator]} ${bind(filterValue(value))}` };
  if (operator === "is") {
    if (value === null || value === "null") return { sql: () => `${target} is null` };
    if (value === true || value === "true") return { sql: () => `${target} is true` };
    if (value === false || value === "false") return { sql: () => `${target} is false` };
  }
  if (operator === "in") {
    const values = Array.isArray(value) ? value : String(value).replace(/^\(|\)$/g, "").split(",");
    return { sql: bind => values.length ? `${target} = any(${bind(values.map(filterValue))})` : "false" };
  }
  if (operator === "cs" || operator === "cd") {
    const symbol = operator === "cs" ? "@>" : "<@";
    if (Array.isArray(value) || typeof value === "object") return { sql: bind => `${target} ${symbol} ${bind(JSON.stringify(value))}::jsonb` };
    return { sql: bind => `${target} ${symbol} ${bind(value)}` };
  }
  throw new Error(`Unsupported filter operator: ${operator}`);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class QueryBuilder<Row = any[]> implements PromiseLike<DbResult<Row>> {
  private mode: Mode | null = null;
  private columns = "*";
  private returning: string | null = null;
  private payload: Record<string, unknown>[] = [];
  private conflict: string | undefined;
  private ignoreDuplicates = false;
  private conditions: Condition[] = [];
  private ordering: string[] = [];
  private limitCount: number | null = null;
  private offsetCount: number | null = null;
  private countMode = false;
  private headOnly = false;
  private cardinality: "many" | "single" | "maybe" = "many";

  constructor(private pool: Pool, private table: string, private meta: (table: string) => Promise<TableMeta>, private signal?: AbortSignal) {
    quoteIdent(table);
  }

  select(columns = "*", options: { count?: "exact" | "planned" | "estimated"; head?: boolean } = {}) {
    if (this.mode && this.mode !== "select") this.returning = columns;
    else { this.mode = "select"; this.columns = columns; }
    this.countMode = Boolean(options.count);
    this.headOnly = Boolean(options.head);
    return this;
  }

  insert(values: Record<string, unknown> | Record<string, unknown>[]) {
    this.mode = "insert";
    this.payload = Array.isArray(values) ? values : [values];
    return this;
  }

  upsert(values: Record<string, unknown> | Record<string, unknown>[], options: { onConflict?: string; ignoreDuplicates?: boolean } = {}) {
    this.mode = "upsert";
    this.payload = Array.isArray(values) ? values : [values];
    this.conflict = options.onConflict;
    this.ignoreDuplicates = Boolean(options.ignoreDuplicates);
    return this;
  }

  update(values: Record<string, unknown>) {
    this.mode = "update";
    this.payload = [values];
    return this;
  }

  delete() {
    this.mode = "delete";
    return this;
  }

  private where(condition: Condition) { this.conditions.push(condition); return this; }
  eq(column: string, value: unknown) { return this.where(operatorCondition(column, "eq", value)); }
  neq(column: string, value: unknown) { return this.where(operatorCondition(column, "neq", value)); }
  gt(column: string, value: unknown) { return this.where(operatorCondition(column, "gt", value)); }
  gte(column: string, value: unknown) { return this.where(operatorCondition(column, "gte", value)); }
  lt(column: string, value: unknown) { return this.where(operatorCondition(column, "lt", value)); }
  lte(column: string, value: unknown) { return this.where(operatorCondition(column, "lte", value)); }
  like(column: string, pattern: string) { return this.where(operatorCondition(column, "like", pattern)); }
  ilike(column: string, pattern: string) { return this.where(operatorCondition(column, "ilike", pattern)); }
  is(column: string, value: null | boolean) { return this.where(operatorCondition(column, "is", value)); }
  in(column: string, values: readonly unknown[]) { return this.where(operatorCondition(column, "in", [...values])); }
  contains(column: string, value: unknown) { return this.where(operatorCondition(column, "cs", value)); }
  containedBy(column: string, value: unknown) { return this.where(operatorCondition(column, "cd", value)); }
  match(values: Record<string, unknown>) { for (const [column, value] of Object.entries(values)) this.eq(column, value); return this; }
  filter(column: string, operator: string, value: unknown) {
    return this.where(operator === "in" && typeof value === "string" ? parseLogic(`${column}.in.${value}`, "and") : operatorCondition(column, operator, value));
  }
  not(column: string, operator: string, value: unknown) {
    const condition = operatorCondition(column, operator, value);
    return this.where({ sql: bind => `not (${condition.sql(bind)})` });
  }
  or(filters: string) { return this.where(parseLogic(filters, "or")); }

  order(column: string, options: { ascending?: boolean; nullsFirst?: boolean } = {}) {
    const direction = options.ascending === false ? "desc" : "asc";
    const nulls = options.nullsFirst === undefined ? "" : options.nullsFirst ? " nulls first" : " nulls last";
    this.ordering.push(`${columnSql(column)} ${direction}${nulls}`);
    return this;
  }
  limit(count: number) { this.limitCount = count; return this; }
  range(from: number, to: number) { this.offsetCount = from; this.limitCount = to - from + 1; return this; }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  single(): QueryBuilder<any> { this.cardinality = "single"; return this; }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  maybeSingle(): QueryBuilder<any> { this.cardinality = "maybe"; return this; }
  abortSignal(signal: AbortSignal) { this.signal = signal; return this; }

  then<TResult1 = DbResult<Row>, TResult2 = never>(
    onfulfilled?: ((value: DbResult<Row>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return (this.execute() as Promise<DbResult<Row>>).then(onfulfilled, onrejected);
  }

  private async execute(): Promise<DbResult> {
    try {
      this.signal?.throwIfAborted();
      const params: unknown[] = [];
      const bind = (value: unknown) => { params.push(value); return `$${params.length}`; };
      const table = `public.${quoteIdent(this.table)}`;
      const where = () => this.conditions.length ? ` where ${this.conditions.map(condition => condition.sql(bind)).join(" and ")}` : "";
      const returning = this.returning === null ? "" : ` returning ${selectSql(this.returning)}`;
      let sql: string;
      let count: number | null = null;

      switch (this.mode) {
        case "select": {
          const filter = where();
          if (this.countMode) {
            const result = await this.pool.query<{ count: number }>(`select count(*)::int as count from ${table}${filter}`, [...params]);
            count = result.rows[0]?.count ?? 0;
            if (this.headOnly) return { data: null, error: null, count, status: 200 };
          }
          sql = `select ${selectSql(this.columns)} from ${table}${filter}`;
          if (this.ordering.length) sql += ` order by ${this.ordering.join(", ")}`;
          if (this.limitCount !== null) sql += ` limit ${Math.max(0, Math.floor(this.limitCount))}`;
          if (this.offsetCount !== null) sql += ` offset ${Math.max(0, Math.floor(this.offsetCount))}`;
          break;
        }
        case "insert":
        case "upsert": {
          if (!this.payload.length) return this.finish([], null);
          const meta = await this.meta(this.table);
          const columns = [...new Set(this.payload.flatMap(row => Object.keys(row).filter(key => row[key] !== undefined)))];
          const values = this.payload.map(row => `(${columns.map(column => row[column] === undefined ? "default" : bind(serializeValue(row[column], meta.types.get(column)))).join(", ")})`);
          sql = `insert into ${table} (${columns.map(quoteIdent).join(", ")}) values ${values.join(", ")}`;
          if (this.mode === "upsert") {
            const target = this.conflict ? this.conflict.split(",").map(column => column.trim()) : meta.primaryKey;
            const updates = columns.filter(column => !target.includes(column));
            sql += ` on conflict (${target.map(quoteIdent).join(", ")}) `;
            sql += this.ignoreDuplicates || !updates.length ? "do nothing" : `do update set ${updates.map(column => `${quoteIdent(column)} = excluded.${quoteIdent(column)}`).join(", ")}`;
          }
          sql += returning;
          break;
        }
        case "update": {
          const meta = await this.meta(this.table);
          const entries = Object.entries(this.payload[0] ?? {}).filter(([, value]) => value !== undefined);
          if (!entries.length) return this.finish([], null);
          const assignments = entries.map(([column, value]) => `${quoteIdent(column)} = ${bind(serializeValue(value, meta.types.get(column)))}`);
          sql = `update ${table} set ${assignments.join(", ")}${where()}${returning}`;
          break;
        }
        case "delete":
          sql = `delete from ${table}${where()}${returning}`;
          break;
        default:
          throw new Error("Query has no operation.");
      }

      const result = await this.pool.query<QueryResultRow>(sql, params);
      const reads = this.mode === "select" || this.returning !== null;
      return this.finish(reads ? result.rows : null, count, result.rowCount ?? 0);
    } catch (error) {
      return { data: null, error: toDbError(error), count: null, status: 400 };
    }
  }

  private finish(rows: QueryResultRow[] | null, count: number | null, affected = 0): DbResult {
    if (rows === null) return { data: null, error: null, count: count ?? (this.mode === "select" ? null : affected), status: 200 };
    if (this.cardinality === "many") return { data: rows, error: null, count, status: 200 };
    if (rows.length === 1) return { data: rows[0], error: null, count, status: 200 };
    if (rows.length === 0 && this.cardinality === "maybe") return { data: null, error: null, count, status: 200 };
    return {
      data: null, count, status: 406,
      error: { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: `The result contains ${rows.length} rows`, hint: null },
    };
  }
}
