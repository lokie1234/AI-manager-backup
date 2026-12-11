// Applies db/bootstrap.sql and pending db/migrations/*.sql to DATABASE_URL.
// Each migration runs in its own transaction and is recorded in schema_migrations.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not configured.");

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query(await readFile(path.join(root, "db/bootstrap.sql"), "utf8"));
  const applied = new Set((await client.query("select name from public.schema_migrations")).rows.map(row => row.name));
  const files = (await readdir(path.join(root, "db/migrations"))).filter(name => name.endsWith(".sql")).sort();
  for (const name of files) {
    if (applied.has(name)) continue;
    const sql = await readFile(path.join(root, "db/migrations", name), "utf8");
    try {
      await client.query("begin");
      await client.query(sql);
      await client.query("insert into public.schema_migrations (name) values ($1)", [name]);
      await client.query("commit");
      console.log(`applied ${name}`);
    } catch (error) {
      await client.query("rollback");
      console.error(`failed ${name}: ${error.message}`);
      process.exitCode = 1;
      break;
    }
  }
} finally {
  await client.end();
}
