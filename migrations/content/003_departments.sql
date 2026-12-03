-- Department scope and required actor columns for content administrators.
-- Existing rows stay nullable and fail closed until an owner explicitly assigns a department.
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
create index if not exists content_users_department_idx on content_users(department);
