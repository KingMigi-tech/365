-- Miguel 365 initial schema (Phase 1 ready; apply when Supabase project exists)
-- Status: Built locally — NOT applied to a live project from this repo session.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  challenge_start_date date not null default current_date,
  timezone text not null default 'UTC',
  xp integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.day_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  day integer not null check (day between 1 and 365),
  status text not null check (status in ('locked','available','in_progress','completed','needs_review')),
  completed_teach_steps jsonb not null default '[]'::jsonb,
  practice_completed boolean not null default false,
  quiz_score integer,
  quiz_passed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, day)
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  day integer not null,
  score integer not null,
  passed boolean not null,
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.learning_journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  day integer,
  understood text not null,
  confused text not null,
  helped_most text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.product_feedback_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  finding_code text not null,
  day integer,
  source text not null,
  observed_friction text not null,
  impact text not null,
  proposed_solution text not null,
  priority text not null check (priority in ('low','medium','high')),
  status text not null check (status in ('Logged','Needs validation','Ready to test','Tested','Released')),
  created_at timestamptz not null default now()
);

create index if not exists day_progress_user_idx on public.day_progress (user_id);
create index if not exists learning_journal_user_idx on public.learning_journal_entries (user_id);
create index if not exists product_feedback_user_idx on public.product_feedback_entries (user_id);

alter table public.profiles enable row level security;
alter table public.day_progress enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.learning_journal_entries enable row level security;
alter table public.product_feedback_entries enable row level security;

create policy "profiles_own" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "day_progress_own" on public.day_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "quiz_attempts_own" on public.quiz_attempts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "learning_journal_own" on public.learning_journal_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "product_feedback_own" on public.product_feedback_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
