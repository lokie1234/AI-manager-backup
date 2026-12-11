-- Applied before db/migrations on the self-hosted PostgreSQL database.
-- The historical migrations were written for Supabase; these objects provide the
-- few platform names they reference so they run unchanged on plain PostgreSQL.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then create role supabase_auth_admin nologin; end if;
end $$;

-- The application connects as the table owner, so RLS policies never apply to it.
create schema if not exists auth;
create or replace function auth.role() returns text language sql stable as $$ select 'service_role'::text $$;
-- Referenced by a retired account table's foreign key; never populated.
create table if not exists auth.users (id uuid primary key);

-- Broadcasts from database triggers are forwarded to browsers by lib/db/realtime.ts.
create schema if not exists realtime;
create or replace function realtime.send(payload jsonb, event text, topic text, private boolean default true)
returns void language sql as $$
  select pg_notify('eiu_realtime', jsonb_build_object('topic', topic, 'event', event, 'payload', payload)::text)
$$;

-- Bucket metadata only; object bytes live on the local storage volume.
create schema if not exists storage;
create table if not exists storage.buckets (
  id text primary key,
  name text not null,
  public boolean default false,
  file_size_limit bigint,
  allowed_mime_types text[],
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.schema_migrations (
  name text primary key,
  applied_at timestamptz not null default now()
);
