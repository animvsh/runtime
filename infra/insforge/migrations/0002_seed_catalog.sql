insert into public.organizations (slug, name)
values ('tbone-solutions', 'T-Bone Solutions')
on conflict (slug) do update set name = excluded.name;

with target_org as (
  select id from public.organizations where slug = 'tbone-solutions'
)
insert into public.tbone_employees (org_id, name, email)
select target_org.id, seed.name, seed.email
from target_org
cross join (values
  ('Maya Chen', 'maya.chen@tbone.example'),
  ('Noah Williams', 'noah.williams@tbone.example'),
  ('Priya Patel', 'priya.patel@tbone.example'),
  ('Liam Garcia', 'liam.garcia@tbone.example')
) as seed(name, email)
on conflict (org_id, (lower(name))) do update set email = excluded.email, active = true;

with target_org as (
  select id from public.organizations where slug = 'tbone-solutions'
)
insert into public.tbone_projects (org_id, name)
select target_org.id, seed.name
from target_org
cross join (values ('Project Atlas'), ('Project Beacon'), ('Project Cedar')) as seed(name)
on conflict (org_id, (lower(name))) do update set active = true;
