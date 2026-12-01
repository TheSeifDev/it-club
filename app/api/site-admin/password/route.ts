import { cookies } from "next/headers.js";
import { NextResponse } from "next/server.js";
import { createSessionToken, hashContentPassword, hashSessionToken, verifyContentPassword, withContentTransaction } from "../../../../lib/db/content.ts";
import { CONTENT_NO_STORE_HEADERS, getContentCookieOptions, requireContentApi } from "../../../../lib/auth/content-access.ts";
import { parseJsonBody, jsonError } from "../_shared.ts";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  const auth = await requireContentApi(request, "read", { allowPendingPasswordChange: true, mutation: true });
  if (!auth.authorized) return auth.response;
  const parsed = await parseJsonBody(request, 8_000);
  if (!parsed.ok) return parsed.response;
  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) return jsonError(400, "A JSON object is required.", "INVALID_INPUT");
  const body = parsed.value as Record<string, unknown>;
  const password = body.password;
  if (typeof password !== "string" || password.length < 12 || password.length > 128) return jsonError(400, "Password must be between 12 and 128 characters.", "INVALID_PASSWORD");
  if (body.confirmPassword !== undefined && body.confirmPassword !== password) return jsonError(400, "Passwords do not match.", "PASSWORDS_DO_NOT_MATCH");
  if (auth.actor.temporaryPasswordExpired) return jsonError(403, "Temporary password expired.", "TEMPORARY_PASSWORD_EXPIRED");
  const currentToken = (await cookies()).get("content_session")?.value;
  if (!currentToken) return jsonError(401, "Content authentication required.", "UNAUTHORIZED");
  try {
    const newHash = await hashContentPassword(password);
    const newToken = createSessionToken();
    const changed = await withContentTransaction(async (client) => {
      const current = await client.query<{ password_hash: string; password_change_required: boolean }>(`select u.password_hash,u.password_change_required from content_users u join content_sessions s on s.user_id=u.id where u.id=$1 and u.enabled=true and s.token_hash=$2 and s.expires_at>now() and (not u.password_change_required or u.temporary_password_expires_at is null or u.temporary_password_expires_at>now()) limit 1 for update of u`, [auth.actor.user.id, hashSessionToken(currentToken)]);
      const user = current.rows[0];
      if (!user) return "unauthorized";
      if (!user.password_change_required && (typeof body.currentPassword !== "string" || !(await verifyContentPassword(body.currentPassword, user.password_hash)))) return "current-password";
      if (await verifyContentPassword(password, user.password_hash)) return "unchanged";
      await client.query(`update content_users set password_hash=$1,password_change_required=false,password_changed_at=now(),temporary_password_issued_at=null,temporary_password_expires_at=null,updated_at=now() where id=$2`, [newHash, auth.actor.user.id]);
      await client.query(`delete from content_sessions where user_id=$1`, [auth.actor.user.id]);
      await client.query(`insert into content_sessions(token_hash,user_id,expires_at) values($1,$2,now()+interval '12 hours')`, [hashSessionToken(newToken), auth.actor.user.id]);
      return "changed";
    });
    if (changed === "unauthorized") return jsonError(401, "Session no longer valid. Sign in again.", "UNAUTHORIZED");
    if (changed === "current-password") return jsonError(403, "Enter your current password to change it.", "CURRENT_PASSWORD_REQUIRED");
    if (changed === "unchanged") return jsonError(400, "Choose a different password.", "PASSWORD_UNCHANGED");
    const response = NextResponse.json({ ok: true, passwordChangeRequired: false }, { headers: CONTENT_NO_STORE_HEADERS });
    response.cookies.set("content_session", newToken, getContentCookieOptions());
    return response;
  } catch { return jsonError(503, "Content service is temporarily unavailable.", "CMS_UNAVAILABLE"); }
}
