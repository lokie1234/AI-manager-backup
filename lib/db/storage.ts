import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { toDbError, type DbError } from "./query";

// File storage on the server's disk, grouped by bucket: STORAGE_DIR/<bucket>/<path>.
const root = () => path.resolve(process.env.STORAGE_DIR?.trim() || path.join(process.cwd(), ".data", "storage"));

function objectPath(bucket: string, key: string) {
  const base = path.join(root(), bucket);
  const target = path.resolve(base, key);
  if (!/^[A-Za-z0-9_-]+$/.test(bucket) || !key || !target.startsWith(base + path.sep)) throw new Error("Invalid storage path.");
  return target;
}

const notFound = (key: string): DbError => ({ message: `Object not found: ${key}`, code: "404", details: null, hint: null });

export function storageBucket(bucket: string) {
  return {
    async download(key: string): Promise<{ data: Blob | null; error: DbError | null }> {
      try {
        return { data: new Blob([new Uint8Array(await readFile(objectPath(bucket, key)))]), error: null };
      } catch (error) {
        return { data: null, error: (error as NodeJS.ErrnoException).code === "ENOENT" ? notFound(key) : toDbError(error) };
      }
    },
    async upload(key: string, body: Blob | ArrayBuffer | Uint8Array | string, options: { upsert?: boolean } = {}) {
      try {
        const target = objectPath(bucket, key);
        await mkdir(path.dirname(target), { recursive: true });
        const bytes = body instanceof Blob ? new Uint8Array(await body.arrayBuffer()) : typeof body === "string" ? body : new Uint8Array(body);
        await writeFile(target, bytes, { flag: options.upsert ? "w" : "wx" });
        return { data: { path: key }, error: null };
      } catch (error) {
        return { data: null, error: toDbError(error) };
      }
    },
    async remove(keys: string[]) {
      try {
        await Promise.all(keys.map(key => rm(objectPath(bucket, key), { force: true })));
        return { data: keys.map(name => ({ name })), error: null };
      } catch (error) {
        return { data: null, error: toDbError(error) };
      }
    },
  };
}
