-- Lingua League initial schema. Apply in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  language text not null,
  timezone text not null default 'Asia/Kabul',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_reports (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.profiles(id) on delete cascade,
  local_date date not null,
  vocabulary_count integer not null check (vocabulary_count between 0 and 500),
  penalty integer not null check (penalty in (0,-2,-4,-6,-10)),
  created_at timestamptz not null default now(),
  unique(participant_id, local_date)
);

create table if not exists public.grammar_entries (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 120),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.exam_submissions (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.profiles(id) on delete cascade,
  exam_name text not null check (exam_name in ('TEST 1','TEST 2','TEST 3','FINAL TEST')),
  score integer not null check (score between 0 and 50),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  check (approved_by is null or approved_by <> participant_id)
);

create table if not exists public.report_corrections (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.daily_reports(id),
  participant_id uuid not null references public.profiles(id),
  old_count integer not null,
  new_count integer not null,
  correction_penalty integer not null default -6,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  event_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.current_profile_count()
returns integer language sql stable security definer set search_path=public
as $$ select count(*)::integer from public.profiles $$;

create or replace function public.calculate_penalty(n integer)
returns integer language sql immutable
as $$ select case when n >= 40 then 0 when n >= 35 then -2 when n >= 30 then -4 when n >= 15 then -6 else -10 end $$;

create or replace function public.approve_exam(p_exam_id uuid)
returns void language plpgsql security definer set search_path=public
as $$
declare e public.exam_submissions;
begin
  select * into e from public.exam_submissions where id=p_exam_id for update;
  if not found then raise exception 'Exam not found'; end if;
  if e.status <> 'pending' then raise exception 'This exam is no longer pending'; end if;
  if e.participant_id = auth.uid() then raise exception 'Self-approval is not allowed'; end if;
  if not exists(select 1 from public.profiles where id=auth.uid()) then raise exception 'Participant profile required'; end if;
  update public.exam_submissions set status='approved', approved_by=auth.uid(), approved_at=now() where id=p_exam_id and status='pending';
  if not found then raise exception 'Exam was already processed'; end if;
  insert into public.audit_log(actor_id,event_type,entity_id,details)
  values(auth.uid(),'exam.approved',p_exam_id,jsonb_build_object('score',e.score,'exam_name',e.exam_name));
end $$;

alter table public.profiles enable row level security;
alter table public.daily_reports enable row level security;
alter table public.grammar_entries enable row level security;
alter table public.exam_submissions enable row level security;
alter table public.report_corrections enable row level security;
alter table public.audit_log enable row level security;

create policy "profiles visible to signed in participants" on public.profiles for select to authenticated using (true);
create policy "participants update own profile" on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());

create policy "reports visible to participants" on public.daily_reports for select to authenticated using (true);
create policy "insert own report for current or historical date guard" on public.daily_reports for insert to authenticated
with check (participant_id=auth.uid() and local_date <= (now() at time zone coalesce((select timezone from public.profiles where id=auth.uid()),'UTC'))::date
and penalty=public.calculate_penalty(vocabulary_count));

create policy "grammar visible to participants" on public.grammar_entries for select to authenticated using (true);
create policy "insert own grammar" on public.grammar_entries for insert to authenticated with check (participant_id=auth.uid());

create policy "exams visible to participants" on public.exam_submissions for select to authenticated using (true);
create policy "submit own exams" on public.exam_submissions for insert to authenticated with check (participant_id=auth.uid() and status='pending' and approved_by is null);
create policy "peer approval rpc" on public.exam_submissions for update to authenticated using (false);

create policy "corrections visible to owner" on public.report_corrections for select to authenticated using (participant_id=auth.uid());
create policy "audit visible to own actor" on public.audit_log for select to authenticated using (actor_id=auth.uid());

grant execute on function public.approve_exam(uuid) to authenticated;
grant execute on function public.calculate_penalty(integer) to authenticated;

-- IMPORTANT: Provision profiles using the trusted admin workflow in SETUP.md.
-- Do not expose the Supabase service-role key in browser code or commit it to Git.
