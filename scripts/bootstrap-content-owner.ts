import { closeContentPoolForTests, hashContentPassword, hasContentDatabase, withContentTransaction } from "../lib/db/content.ts";

async function main() {
  const email = process.env.CONTENT_OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.CONTENT_OWNER_PASSWORD;
  if (!hasContentDatabase()) throw new Error("CONTENT_DATABASE_URL is required.");
  if (!email || email.length > 254 || !password || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 128) throw new Error("Set CONTENT_OWNER_EMAIL and CONTENT_OWNER_PASSWORD (12–128 characters) explicitly.");
  const passwordHash = await hashContentPassword(password);
  await withContentTransaction(async (client) => {
    await client.query("select pg_advisory_xact_lock(87460123)");
    const existing = await client.query<{ id: string }>("select id from content_users where role='owner' limit 1");
    if (existing.rows.length) throw new Error("A content owner already exists; bootstrap is one-time.");
    await client.query("insert into content_users(email,password_hash,role,enabled,password_change_required,temporary_password_issued_at,temporary_password_expires_at) values($1,$2,'owner',true,true,now(),now()+interval '24 hours')", [email,passwordHash]);
  });
  console.log("Content owner created. Change the temporary password at first login within 24 hours. No password was logged.");
}
main().catch((error) => { console.error(error instanceof Error ? error.message : "Bootstrap failed."); process.exitCode = 1; }).finally(closeContentPoolForTests);
