import { createHash } from "node:crypto";
import { withContentTransaction } from "../db/content.ts";

// Email limiting remains authoritative even if the hosting proxy cannot supply a trusted IP.
// Both counters are shared across processes; database errors fail closed at the login endpoint.
export async function checkContentLoginRateLimit(ip: string, email: string) {
  const keys = [
    { key: createHash("sha256").update(`ip:${ip}`).digest("hex"), max: 30 },
    { key: createHash("sha256").update(`email:${email}`).digest("hex"), max: 10 },
  ];
  return withContentTransaction(async (client) => {
    let retryAfterSeconds = 0;
    for (const { key, max } of keys) {
      const result = await client.query<{ attempts: number; retry_seconds: number }>(`insert into content_login_rate_limits(key_hash,attempts,window_ends_at) values($1,1,now()+interval '15 minutes') on conflict(key_hash) do update set attempts=case when content_login_rate_limits.window_ends_at<=now() then 1 else content_login_rate_limits.attempts+1 end,window_ends_at=case when content_login_rate_limits.window_ends_at<=now() then now()+interval '15 minutes' else content_login_rate_limits.window_ends_at end returning attempts,ceil(extract(epoch from (window_ends_at-now())))::integer as retry_seconds`, [key]);
      if (result.rows[0].attempts > max) retryAfterSeconds = Math.max(retryAfterSeconds, result.rows[0].retry_seconds);
    }
    await client.query(`delete from content_login_rate_limits where key_hash in (select key_hash from content_login_rate_limits where window_ends_at<now()-interval '1 day' limit 100)`);
    return { allowed: retryAfterSeconds === 0, retryAfterSeconds };
  });
}
