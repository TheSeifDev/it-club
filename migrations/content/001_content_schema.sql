-- Independent public-site content service. Apply manually to the Neon content database.
-- This schema intentionally has no Supabase/auth.users dependency and no public grants.
create extension if not exists pgcrypto;

create table if not exists content_users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  password_hash text not null,
  role text not null check (role in ('owner','editor','publisher')),
  department text check (department is null or department in ('oc','hr','pr')),
  enabled boolean not null default true,
  password_change_required boolean not null default false,
  temporary_password_issued_at timestamptz,
  temporary_password_expires_at timestamptz,
  password_changed_at timestamptz,
  created_by uuid references content_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table content_users add column if not exists id uuid not null default gen_random_uuid();
alter table content_users add column if not exists email text;
alter table content_users add column if not exists role text not null default 'editor';
alter table content_users add column if not exists department text;
alter table content_users add column if not exists enabled boolean not null default true;
alter table content_users add column if not exists password_change_required boolean not null default false;
alter table content_users add column if not exists temporary_password_expires_at timestamptz;
do $$
begin
  alter table content_users add constraint content_users_department_check check (department is null or department in ('oc','hr','pr'));
exception when duplicate_object then null;
end $$;
create unique index if not exists content_users_email_lower_idx on content_users (lower(email));
create index if not exists content_users_enabled_idx on content_users (enabled, role);
create index if not exists content_users_department_idx on content_users(department);

create table if not exists content_sessions (
  token_hash text primary key,
  user_id uuid not null references content_users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists content_sessions_expiry_idx on content_sessions (expires_at);
create index if not exists content_sessions_user_idx on content_sessions (user_id);

create table if not exists site_content_entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('member','board','track','event','sponsor','announcement','page')),
  slug text not null check (length(slug) between 1 and 120 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort_order integer not null default 0 check (sort_order between 0 and 100000),
  featured boolean not null default false,
  publish_at timestamptz,
  unpublish_at timestamptz,
  revision integer not null default 1 check (revision > 0),
  draft_data jsonb not null check (jsonb_typeof(draft_data) = 'object' and jsonb_typeof(draft_data->'title') = 'string'),
  seed_key text unique,
  created_by uuid references content_users(id) on delete set null,
  updated_by uuid references content_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (publish_at is null or unpublish_at is null or unpublish_at > publish_at),
  unique (kind, slug)
);
create index if not exists site_content_entries_kind_order_idx on site_content_entries(kind,sort_order,slug);
create index if not exists site_content_entries_status_idx on site_content_entries(status,kind);

create table if not exists site_content_publications (
  entry_id uuid primary key references site_content_entries(id) on delete cascade,
  kind text not null,
  slug text not null,
  sort_order integer not null,
  featured boolean not null default false,
  publish_at timestamptz,
  unpublish_at timestamptz,
  revision integer not null,
  data jsonb not null check (jsonb_typeof(data) = 'object' and jsonb_typeof(data->'title') = 'string'),
  published_at timestamptz not null default now(),
  unique (kind,slug)
);
create index if not exists site_content_publications_order_idx on site_content_publications(kind,sort_order,slug);

create table if not exists site_content_audit (
  id bigint generated always as identity primary key,
  entry_id uuid references site_content_entries(id) on delete set null,
  actor_id uuid references content_users(id) on delete set null,
  kind text,
  action text not null,
  from_revision integer,
  to_revision integer,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists site_content_audit_entry_created_idx on site_content_audit(entry_id,created_at desc);

-- The application uses a server-only Neon connection string. No client grants are added.
revoke all on all tables in schema public from public;
