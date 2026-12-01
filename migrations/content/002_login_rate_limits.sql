-- Shared across instances and restarts, independent of recruitment rate limits.
create table if not exists content_login_rate_limits (
  key_hash text primary key,
  attempts integer not null check (attempts > 0),
  window_ends_at timestamptz not null
);
create index if not exists content_login_rate_limits_expiry_idx on content_login_rate_limits(window_ends_at);
revoke all on content_login_rate_limits from public;
