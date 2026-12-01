import { closeContentPoolForTests, hashContentPassword, withContentTransaction } from "../lib/db/content.ts";

// Operator-only recovery; never exposed as a public route or automatic email grant.
async function main() {
  const email = process.env.CONTENT_OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.CONTENT_OWNER_PASSWORD;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 12 || password.length > 128) throw new Error("Explicit owner email and a 12–128 character temporary password are required.");
  const hash = await hashContentPassword(password);
  await withContentTransaction(async (client) => {
    const result = await client.query<{ id: string }>("update content_users set password_hash=$1,password_change_required=true,temporary_password_issued_at=now(),temporary_password_expires_at=now()+interval '24 hours',password_changed_at=null,updated_at=now() where lower(email)=lower($2) and role='owner' and enabled=true returning id", [hash,email]);
    if (!result.rows[0]) throw new Error("No enabled owner matches that email. No account was created or granted.");
    await client.query("delete from content_sessions where user_id=$1", [result.rows[0].id]);
  });
  console.log("Owner temporary password reset; all sessions revoked. No password was logged.");
}
main().catch((error) => { console.error(error instanceof Error ? error.message : "Owner recovery failed."); process.exitCode = 1; }).finally(closeContentPoolForTests);
