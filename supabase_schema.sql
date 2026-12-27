-- ============================================================================
-- NewsHub HCMUS - Supabase Postgres Schema with Strict Row Level Security (RLS)
-- Paste & Run this ONCE in your Supabase Project -> SQL Editor
-- ============================================================================

-- 1. Per-user Study Profile (CTĐT, Lớp, Mục tiêu GPA)
create table if not exists public.user_study_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  program_id text not null default 'fit-ttnt-2026',
  class_code text not null default '',
  current_semester int not null default 1 check (current_semester between 1 and 8),
  target_gpa numeric(4,2) not null default 8.0,
  updated_at timestamptz not null default now()
);

-- 2. Per-user Courses & GPA Scores (stored as JSONB array for fast atomic sync)
create table if not exists public.user_cloud_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  study_profile jsonb not null default '{}'::jsonb,
  study_courses jsonb not null default '[]'::jsonb,
  drl_history jsonb not null default '[]'::jsonb,
  saved_urls jsonb not null default '[]'::jsonb,
  custom_sources jsonb not null default '[]'::jsonb,
  notify_email text not null default '',
  notify_ntfy_topic text not null default '',
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS) on every table
alter table public.user_study_profiles enable row level security;
alter table public.user_cloud_state enable row level security;

-- Strict Policies: Users can ONLY read/write their own rows (auth.uid() = user_id)
drop policy if exists "Users own study_profiles" on public.user_study_profiles;
create policy "Users own study_profiles"
  on public.user_study_profiles
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users own cloud_state" on public.user_cloud_state;
create policy "Users own cloud_state"
  on public.user_cloud_state
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
