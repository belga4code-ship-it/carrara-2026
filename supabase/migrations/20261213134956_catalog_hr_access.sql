-- Export of the migration already applied to the catalog project.
-- HR identities remain in the HR project; only catalog authorization lives here.
create table if not exists public.catalog_hr_access (
 user_id uuid primary key,
 display_name text not null,
 role text not null check(role in ('editor','publisher','admin')),
 active boolean not null default true
);
alter table public.catalog_hr_access enable row level security;
revoke all on public.catalog_hr_access from public,anon,authenticated;
grant all on public.catalog_hr_access to service_role;
notify pgrst,'reload schema';
