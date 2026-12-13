-- Additive migration: existing survey/opinion data is not touched.
begin;
create table if not exists public.catalog_admin_users (
 user_id uuid primary key references auth.users(id),
 display_name text not null,
 role text not null check (role in ('editor','publisher','admin')),
 active boolean not null default true
);
create table if not exists public.catalog_state (
 id text primary key check(id='main'),
 draft jsonb not null,
 published jsonb not null,
 version bigint not null default 1,
 published_version bigint not null default 1,
 updated_at timestamptz not null default now()
);
create table if not exists public.catalog_revisions (
 id bigint generated always as identity primary key,
 version bigint not null unique,
 action text not null check(action in ('initialize','save','publish','restore')),
 actor_id text not null,
 actor_name text not null,
 summary text not null default '',
 document jsonb not null,
 created_at timestamptz not null default now()
);
alter table public.catalog_admin_users enable row level security;
alter table public.catalog_state enable row level security;
alter table public.catalog_revisions enable row level security;
revoke all on public.catalog_admin_users,public.catalog_state,public.catalog_revisions from anon,authenticated;
grant all on public.catalog_admin_users,public.catalog_state,public.catalog_revisions to service_role;
grant usage,select on sequence public.catalog_revisions_id_seq to service_role;

create or replace function public.catalog_commit(
 p_action text,p_expected bigint,p_document jsonb,p_actor_id text,p_actor_name text,p_summary text
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare s public.catalog_state%rowtype; v bigint;
begin
 if p_action='initialize' then
  insert into public.catalog_state(id,draft,published) values('main',p_document,p_document) on conflict do nothing;
  if not found then raise exception 'CATALOG_ALREADY_INITIALIZED'; end if;
  insert into public.catalog_revisions(version,action,actor_id,actor_name,summary,document)
    values(1,p_action,p_actor_id,p_actor_name,p_summary,p_document);
  return jsonb_build_object('version',1,'publishedVersion',1);
 end if;
 select * into s from public.catalog_state where id='main' for update;
 if not found then raise exception 'CATALOG_NOT_INITIALIZED'; end if;
 if s.version<>p_expected then raise exception 'CATALOG_CONFLICT'; end if;
 if p_action not in ('save','publish','restore') then raise exception 'CATALOG_INVALID_ACTION'; end if;
 v:=s.version+1;
 if p_action='publish' then
  update public.catalog_state set published=draft,version=v,published_version=v,updated_at=now() where id='main';
  p_document:=s.draft;
 else
  update public.catalog_state set draft=p_document,version=v,updated_at=now() where id='main';
 end if;
 insert into public.catalog_revisions(version,action,actor_id,actor_name,summary,document)
   values(v,p_action,p_actor_id,p_actor_name,p_summary,p_document);
 return jsonb_build_object('version',v,'publishedVersion',case when p_action='publish' then v else s.published_version end);
end $$;
revoke all on function public.catalog_commit(text,bigint,jsonb,text,text,text) from public,anon,authenticated;
grant execute on function public.catalog_commit(text,bigint,jsonb,text,text,text) to service_role;

-- Original and optimized uploads use immutable paths. No public upload policy.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('catalog-media','catalog-media',true,12582912,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
notify pgrst,'reload schema';
commit;
