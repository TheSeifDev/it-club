-- Additive media storage for CMS content. Apply manually to the independent Neon content database.
-- Only validated, metadata-stripped WebP output is persisted; originals never reach this table.
create table if not exists content_media (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references content_users(id) on delete restrict,
  content_kind text not null check (content_kind in ('member','board','track','event','sponsor','announcement','page')),
  content_slug text check (content_slug is null or (length(content_slug) between 1 and 120 and content_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')),
  mime text not null default 'image/webp' check (mime = 'image/webp'),
  width integer not null check (width between 1 and 12000),
  height integer not null check (height between 1 and 12000),
  byte_size integer not null check (byte_size between 1 and 250 * 1024),
  checksum_sha256 text not null check (checksum_sha256 ~ '^[0-9a-f]{64}$'),
  bytes bytea not null check (octet_length(bytes) between 1 and 250 * 1024),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (byte_size = octet_length(bytes))
);
create index if not exists content_media_owner_scope_idx on content_media(owner_id,content_kind,content_slug);
create index if not exists content_media_scope_idx on content_media(content_kind,content_slug,created_at desc);
revoke all on content_media from public;
