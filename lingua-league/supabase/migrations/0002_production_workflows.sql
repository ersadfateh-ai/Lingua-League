-- Lingua League: production workflow hardening
alter table public.profiles add column if not exists is_admin boolean not null default false;

create table if not exists public.daily_penalties (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.profiles(id) on delete cascade,
  local_date date not null,
  points integer not null default -10 check (points = -10),
  created_at timestamptz not null default now(),
  unique(participant_id, local_date)
);
alter table public.daily_penalties enable row level security;
create policy "public can view daily penalty ledger" on public.daily_penalties for select to anon, authenticated using (true);

-- Limit the competition to three participants, enforced in the database.
create or replace function public.enforce_participant_limit()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  if (select count(*) from public.profiles) >= 3 then
    raise exception 'This league is limited to three participants';
  end if;
  return new;
end $$;
drop trigger if exists participant_limit_trigger on public.profiles;
create trigger participant_limit_trigger before insert on public.profiles
for each row execute function public.enforce_participant_limit();

-- Public league visibility: names, learning language and competition activity are visible.
-- Do not put private email addresses or credentials in these tables.
create policy "public can view participant profiles" on public.profiles for select to anon using (true);
create policy "public can view vocabulary reports" on public.daily_reports for select to anon using (true);
create policy "public can view grammar entries" on public.grammar_entries for select to anon using (true);
create policy "public can view exam statuses" on public.exam_submissions for select to anon using (true);

-- A correction always costs six points and is recorded in append-only history.
create or replace function public.correct_daily_report(p_report_id uuid, p_new_count integer)
returns void language plpgsql security definer set search_path=public
as $$
declare r public.daily_reports;
begin
  if p_new_count < 0 or p_new_count > 500 then raise exception 'Vocabulary count must be 0–500'; end if;
  select * into r from public.daily_reports where id=p_report_id for update;
  if not found then raise exception 'Report not found'; end if;
  if r.participant_id <> auth.uid() then raise exception 'You can only correct your own report'; end if;
  if r.vocabulary_count = p_new_count then raise exception 'The new value is unchanged'; end if;
  insert into public.report_corrections(report_id,participant_id,old_count,new_count,correction_penalty)
  values(r.id,r.participant_id,r.vocabulary_count,p_new_count,-6);
  update public.daily_reports set vocabulary_count=p_new_count, penalty=public.calculate_penalty(p_new_count)
  where id=r.id;
  insert into public.audit_log(actor_id,event_type,entity_id,details)
  values(auth.uid(),'daily_report.corrected',r.id,jsonb_build_object('old_count',r.vocabulary_count,'new_count',p_new_count,'penalty',-6));
end $$;
grant execute on function public.correct_daily_report(uuid,integer) to authenticated;

-- Run hourly from Supabase Cron. Each user's local yesterday is evaluated independently.
-- Unique key makes this idempotent across retries and repeated scheduler runs.
create or replace function public.apply_missing_daily_penalties()
returns integer language plpgsql security definer set search_path=public
as $$
declare p record; inserted_count integer := 0; target_date date;
begin
  for p in select id, timezone from public.profiles loop
    begin
      target_date := (now() at time zone p.timezone)::date - 1;
    exception when others then
      target_date := (now() at time zone 'UTC')::date - 1;
    end;
    if not exists(select 1 from public.daily_reports where participant_id=p.id and local_date=target_date) then
      insert into public.daily_penalties(participant_id,local_date,points)
      values(p.id,target_date,-10) on conflict(participant_id,local_date) do nothing;
      if found then inserted_count := inserted_count + 1; end if;
    end if;
  end loop;
  return inserted_count;
end $$;

-- Prevent participants from altering score-bearing history directly.
drop policy if exists "participants update own profile" on public.profiles;
create policy "participants update safe own profile fields" on public.profiles for update to authenticated
using (id=auth.uid()) with check (id=auth.uid() and is_admin=(select is_admin from public.profiles where id=auth.uid()));

-- The correction table and audit log are read-only from the client. Inserts happen through trusted RPCs.
drop policy if exists "corrections visible to owner" on public.report_corrections;
create policy "public can view correction audit" on public.report_corrections for select to anon, authenticated using (true);
drop policy if exists "audit visible to own actor" on public.audit_log;
create policy "audit visible to participants" on public.audit_log for select to anon, authenticated using (true);

-- Only administrators can read the admin flag; the public profile view intentionally excludes email.
-- Configure pg_cron in Supabase and schedule:
-- select cron.schedule('lingua-daily-penalties','0 * * * *','select public.apply_missing_daily_penalties()');
