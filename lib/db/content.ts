import { createHash, randomBytes, scrypt as nodeScrypt, timingSafeEqual } from "node:crypto";
import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";
const scrypt = (password: string | Buffer, salt: string | Buffer, keylen: number, options: object) => new Promise<Buffer>((resolve, reject) => nodeScrypt(password, salt, keylen, options, (error, derived) => error ? reject(error) : resolve(derived as Buffer)));
let pool: Pool | undefined;
export function hasContentDatabase(): boolean { return Boolean(process.env.CONTENT_DATABASE_URL?.trim()); }
export function getContentPool(): Pool {
  if (!pool) {
    const connectionString = process.env.CONTENT_DATABASE_URL?.trim();
    if (!connectionString) throw new Error("CONTENT_DATABASE_URL is not configured.");
    const parsed = new URL(connectionString);
    const isLocal = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    for (const key of ["sslmode", "sslrootcert", "sslcert", "sslkey"]) parsed.searchParams.delete(key);
    pool = new Pool({ connectionString: parsed.toString(), max: 5, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000, ssl: isLocal ? undefined : { rejectUnauthorized: true } });
  }
  return pool;
}
export async function query<T extends QueryResultRow = QueryResultRow>(text: string, values: unknown[] = []): Promise<QueryResult<T>> { return getContentPool().query<T>(text, values); }
export async function withContentTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> { const client = await getContentPool().connect(); try { await client.query("begin"); const result = await work(client); await client.query("commit"); return result; } catch (error) { await client.query("rollback").catch(() => undefined); throw error; } finally { client.release(); } }
export async function hashContentPassword(password: string): Promise<string> { if (password.length > 128) throw new Error("Password exceeds maximum length."); const salt = randomBytes(16); const derived = await scrypt(password, salt, 64, { N: 32_768, r: 8, p: 3, maxmem: 128 * 1024 * 1024 }); return `scrypt$32768$8$3$${salt.toString("base64url")}$${derived.toString("base64url")}`; }
export async function verifyContentPassword(password: string, encoded: string): Promise<boolean> { if (password.length > 128) return false; const parts = encoded.split("$"); if (parts.length !== 6 || parts[0] !== "scrypt" || parts[1] !== "32768" || parts[2] !== "8" || parts[3] !== "3") return false; const salt = Buffer.from(parts[4], "base64url"); const expected = Buffer.from(parts[5], "base64url"); if (salt.length !== 16 || expected.length !== 64) return false; const actual = await scrypt(password, salt, 64, { N: 32_768, r: 8, p: 3, maxmem: 128 * 1024 * 1024 }); return timingSafeEqual(actual, expected); }
export function createSessionToken(): string { return randomBytes(32).toString("base64url"); }
export function hashSessionToken(token: string): string { return createHash("sha256").update(token).digest("hex"); }
export function closeContentPoolForTests(): Promise<void> { return pool?.end() ?? Promise.resolve(); }
