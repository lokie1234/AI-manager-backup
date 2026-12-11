-- Rows deleted from the admin Reports page, kept 30 days for restore.
create table if not exists public.report_trash (
  id bigint generated always as identity primary key,
  label text not null default '',
  rows jsonb not null default '[]'::jsonb check (jsonb_typeof(rows) = 'array'),
  deleted_at timestamptz not null default now()
);

create index if not exists report_trash_deleted_idx on public.report_trash (deleted_at desc);
