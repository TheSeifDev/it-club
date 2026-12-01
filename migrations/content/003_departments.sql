-- Department scope for non-owner content administrators. Existing rows stay nullable
-- and therefore fail closed until an owner explicitly assigns a department.
alter table content_users add column if not exists department text;
do $$
begin
  alter table content_users add constraint content_users_department_check check (department is null or department in ('oc','hr','pr'));
exception when duplicate_object then null;
end $$;
create index if not exists content_users_department_idx on content_users(department);
