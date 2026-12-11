-- Agentic AI 2 voucher sign-ups from the Section 2 closing slide.
create table if not exists public.voucher_registrations (
  id text primary key default gen_random_uuid()::text,
  name text not null check (char_length(name) between 1 and 80),
  email text not null check (char_length(email) between 3 and 100),
  session_id text not null default '',
  submitted_at timestamptz not null default now()
);

create index if not exists voucher_registrations_submitted_idx on public.voucher_registrations (submitted_at desc);
