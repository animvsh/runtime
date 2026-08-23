create extension if not exists pgcrypto;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.organization_members (
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  role text not null default 'member' check (role in ('owner', 'publisher', 'member', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create or replace function public.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select exists (
    select 1
    from public.organization_members membership
    where membership.org_id = target_org_id
      and membership.user_id = (select auth.uid())
  );
$$;

create or replace function public.org_role(target_org_id uuid)
returns text
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select membership.role
  from public.organization_members membership
  where membership.org_id = target_org_id
    and membership.user_id = (select auth.uid())
  limit 1;
$$;

revoke all on function public.is_org_member(uuid) from public;
revoke all on function public.org_role(uuid) from public;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.org_role(uuid) to authenticated;

create table public.devices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  platform text not null default 'macos' check (platform = 'macos'),
  app_version text not null default '0.1.0',
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (org_id, user_id, name)
);

create table public.recording_sessions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id uuid not null references public.devices(id) on delete restrict,
  title text not null,
  target_origin text not null,
  status text not null default 'recording' check (status in ('recording', 'uploaded', 'compiling', 'compiled', 'failed')),
  compiler_mode text check (compiler_mode in ('model', 'deterministic-fallback')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.recording_events (
  id uuid primary key default gen_random_uuid(),
  recording_id uuid not null references public.recording_sessions(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  sequence integer not null check (sequence > 0),
  occurred_at timestamptz not null,
  source text not null check (source in ('browser-extension', 'mac-app', 'custom-tool')),
  kind text not null check (kind in ('navigate', 'select', 'submit', 'api-result', 'verification')),
  route text not null,
  target jsonb not null default '{}'::jsonb,
  fields jsonb not null default '{}'::jsonb,
  result jsonb,
  created_at timestamptz not null default now(),
  unique (recording_id, sequence)
);

create table public.capabilities (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  slug text not null,
  name text not null,
  summary text not null,
  risk text not null default 'high' check (risk in ('low', 'medium', 'high')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (org_id, slug)
);

create table public.capability_versions (
  id uuid primary key default gen_random_uuid(),
  capability_id uuid not null references public.capabilities(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  source_recording_id uuid not null references public.recording_sessions(id) on delete restrict,
  version integer not null check (version > 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'revoked')),
  compiler_model text not null,
  compiled_spec jsonb not null,
  files jsonb not null,
  sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  signature text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  unique (capability_id, version)
);

create table public.device_skill_syncs (
  device_id uuid not null references public.devices(id) on delete cascade,
  capability_version_id uuid not null references public.capability_versions(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  installed_sha256 text not null,
  installed_path text not null,
  synced_at timestamptz not null default now(),
  primary key (device_id, capability_version_id)
);

create table public.executions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  capability_version_id uuid not null references public.capability_versions(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  device_id uuid not null references public.devices(id) on delete restrict,
  status text not null default 'previewed' check (status in ('previewed', 'approved', 'running', 'succeeded', 'failed', 'expired')),
  input jsonb not null,
  resolved_input jsonb,
  result jsonb,
  idempotency_key uuid not null default gen_random_uuid() unique,
  error_message text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.execution_approvals (
  id uuid primary key default gen_random_uuid(),
  execution_id uuid not null unique references public.executions(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  preview_sha256 text not null,
  expires_at timestamptz not null default (now() + interval '10 minutes'),
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_device_id uuid references public.devices(id) on delete set null,
  event_type text not null,
  subject_type text not null,
  subject_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.tbone_employees (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  email text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.tbone_projects (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.tbone_access_grants (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  employee_id uuid not null references public.tbone_employees(id) on delete restrict,
  project_id uuid not null references public.tbone_projects(id) on delete restrict,
  role text not null check (role in ('viewer', 'editor', 'admin')),
  expires_at timestamptz not null,
  justification text not null,
  granted_by uuid not null references auth.users(id) on delete restrict,
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index recording_events_recording_sequence_idx on public.recording_events(recording_id, sequence);
create index capability_versions_org_status_idx on public.capability_versions(org_id, status, created_at desc);
create index executions_org_created_idx on public.executions(org_id, created_at desc);
create index audit_events_org_created_idx on public.audit_events(org_id, created_at desc);
create index tbone_grants_lookup_idx on public.tbone_access_grants(org_id, employee_id, project_id, created_at desc);
create unique index tbone_employees_org_name_uidx on public.tbone_employees(org_id, lower(name));
create unique index tbone_employees_org_email_uidx on public.tbone_employees(org_id, lower(email));
create unique index tbone_projects_org_name_uidx on public.tbone_projects(org_id, lower(name));

create or replace function public.grant_tbone_access(
  p_employee_name text,
  p_project_name text,
  p_role text,
  p_days integer,
  p_justification text,
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  employee_row public.tbone_employees%rowtype;
  project_row public.tbone_projects%rowtype;
  grant_row public.tbone_access_grants%rowtype;
  actor_id uuid := (select auth.uid());
begin
  if actor_id is null then raise exception 'Authentication required'; end if;
  if p_role not in ('viewer', 'editor', 'admin') then raise exception 'Invalid role'; end if;
  if p_days < 1 or p_days > 365 then raise exception 'Days must be between 1 and 365'; end if;
  if length(trim(p_justification)) < 3 then raise exception 'Justification is required'; end if;

  select employee.* into strict employee_row
  from public.tbone_employees employee
  where lower(employee.name) = lower(trim(p_employee_name)) and employee.active;

  select project.* into strict project_row
  from public.tbone_projects project
  where lower(project.name) = lower(trim(p_project_name))
    and project.org_id = employee_row.org_id and project.active;

  if not public.is_org_member(employee_row.org_id) then raise exception 'Organization access denied'; end if;

  insert into public.tbone_access_grants (
    org_id, employee_id, project_id, role, expires_at, justification, granted_by, idempotency_key
  ) values (
    employee_row.org_id, employee_row.id, project_row.id, p_role,
    now() + make_interval(days => p_days), trim(p_justification), actor_id, p_idempotency_key
  )
  on conflict (idempotency_key) do update set idempotency_key = excluded.idempotency_key
  returning * into grant_row;

  insert into public.audit_events (org_id, actor_user_id, event_type, subject_type, subject_id, details)
  values (
    grant_row.org_id, actor_id, 'tbone.access_granted', 'tbone_access_grant', grant_row.id,
    jsonb_build_object('employee', employee_row.name, 'project', project_row.name, 'role', grant_row.role, 'expiresAt', grant_row.expires_at)
  );

  return jsonb_build_object(
    'id', grant_row.id,
    'employee', employee_row.name,
    'project', project_row.name,
    'role', grant_row.role,
    'expiresAt', grant_row.expires_at,
    'grantedBy', actor_id,
    'createdAt', grant_row.created_at
  );
exception
  when no_data_found then raise exception 'Employee or project did not resolve exactly';
  when too_many_rows then raise exception 'Employee or project is ambiguous';
end;
$$;

revoke all on function public.grant_tbone_access(text, text, text, integer, text, uuid) from public;
grant execute on function public.grant_tbone_access(text, text, text, integer, text, uuid) to authenticated;

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.devices enable row level security;
alter table public.recording_sessions enable row level security;
alter table public.recording_events enable row level security;
alter table public.capabilities enable row level security;
alter table public.capability_versions enable row level security;
alter table public.device_skill_syncs enable row level security;
alter table public.executions enable row level security;
alter table public.execution_approvals enable row level security;
alter table public.audit_events enable row level security;
alter table public.tbone_employees enable row level security;
alter table public.tbone_projects enable row level security;
alter table public.tbone_access_grants enable row level security;

drop policy if exists organizations_member_read on public.organizations;
create policy organizations_member_read on public.organizations for select to authenticated
using (public.is_org_member(id));

drop policy if exists organization_members_member_read on public.organization_members;
create policy organization_members_member_read on public.organization_members for select to authenticated
using (public.is_org_member(org_id));

drop policy if exists devices_owner_all on public.devices;
create policy devices_owner_all on public.devices for all to authenticated
using (user_id = (select auth.uid()) and public.is_org_member(org_id))
with check (user_id = (select auth.uid()) and public.is_org_member(org_id));

drop policy if exists recordings_member_read on public.recording_sessions;
create policy recordings_member_read on public.recording_sessions for select to authenticated
using (public.is_org_member(org_id));
drop policy if exists recordings_owner_insert on public.recording_sessions;
create policy recordings_owner_insert on public.recording_sessions for insert to authenticated
with check (user_id = (select auth.uid()) and public.is_org_member(org_id));
drop policy if exists recordings_owner_update on public.recording_sessions;
create policy recordings_owner_update on public.recording_sessions for update to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists recording_events_member_read on public.recording_events;
create policy recording_events_member_read on public.recording_events for select to authenticated
using (public.is_org_member(org_id));
drop policy if exists recording_events_owner_insert on public.recording_events;
create policy recording_events_owner_insert on public.recording_events for insert to authenticated
with check (user_id = (select auth.uid()) and public.is_org_member(org_id));

drop policy if exists capabilities_member_read on public.capabilities;
create policy capabilities_member_read on public.capabilities for select to authenticated
using (public.is_org_member(org_id));
drop policy if exists capability_versions_member_read on public.capability_versions;
create policy capability_versions_member_read on public.capability_versions for select to authenticated
using (public.is_org_member(org_id));

drop policy if exists skill_sync_owner_all on public.device_skill_syncs;
create policy skill_sync_owner_all on public.device_skill_syncs for all to authenticated
using (public.is_org_member(org_id) and exists (
  select 1 from public.devices device where device.id = device_id and device.user_id = (select auth.uid())
))
with check (public.is_org_member(org_id) and exists (
  select 1 from public.devices device where device.id = device_id and device.user_id = (select auth.uid())
));

drop policy if exists executions_member_read on public.executions;
create policy executions_member_read on public.executions for select to authenticated
using (public.is_org_member(org_id));
drop policy if exists executions_owner_insert on public.executions;
create policy executions_owner_insert on public.executions for insert to authenticated
with check (user_id = (select auth.uid()) and public.is_org_member(org_id));
drop policy if exists executions_owner_update on public.executions;
create policy executions_owner_update on public.executions for update to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists approvals_owner_all on public.execution_approvals;
create policy approvals_owner_all on public.execution_approvals for all to authenticated
using (user_id = (select auth.uid()) and public.is_org_member(org_id))
with check (user_id = (select auth.uid()) and public.is_org_member(org_id));

drop policy if exists audit_member_read on public.audit_events;
create policy audit_member_read on public.audit_events for select to authenticated
using (public.is_org_member(org_id));

drop policy if exists tbone_employees_member_read on public.tbone_employees;
create policy tbone_employees_member_read on public.tbone_employees for select to authenticated
using (public.is_org_member(org_id));
drop policy if exists tbone_projects_member_read on public.tbone_projects;
create policy tbone_projects_member_read on public.tbone_projects for select to authenticated
using (public.is_org_member(org_id));
drop policy if exists tbone_grants_member_read on public.tbone_access_grants;
create policy tbone_grants_member_read on public.tbone_access_grants for select to authenticated
using (public.is_org_member(org_id));

grant select on public.organizations, public.organization_members, public.capabilities,
  public.capability_versions, public.audit_events, public.tbone_employees,
  public.tbone_projects, public.tbone_access_grants to authenticated;
grant select, insert, update on public.devices, public.recording_sessions,
  public.recording_events, public.device_skill_syncs, public.executions,
  public.execution_approvals to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'insforge_realtime') then
    alter publication insforge_realtime add table public.audit_events;
  end if;
exception when duplicate_object then null;
end $$;
