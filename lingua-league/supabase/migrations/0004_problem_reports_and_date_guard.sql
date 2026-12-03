-- Only today's local date can be newly reported; older records use correction RPC.
drop policy if exists "insert own report for current or historical date guard" on public.daily_reports;
create policy "insert own report for current local date only" on public.daily_reports for insert to authenticated
with check (
  participant_id=auth.uid()
  and local_date=(now() at time zone coalesce((select timezone from public.profiles where id=auth.uid()),'UTC'))::date
  and penalty=public.calculate_penalty(vocabulary_count)
);

create table if not exists public.problem_reports (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check(category in ('bug','suggestion','technical_issue')),
  message text not null check(char_length(trim(message)) between 10 and 3000),
  status text not null default 'open' check(status in ('open','reviewing','resolved')),
  created_at timestamptz not null default now()
);
alter table public.problem_reports enable row level security;
create policy "participants submit own problem reports" on public.problem_reports for insert to authenticated with check(participant_id=auth.uid());
create policy "participants see own problem reports" on public.problem_reports for select to authenticated using(participant_id=auth.uid());
create policy "admins review problem reports" on public.problem_reports for select to authenticated using(exists(select 1 from public.profiles p where p.id=auth.uid() and p.is_admin));

create or replace function public.set_problem_report_status(p_report_id uuid, p_status text)
returns void language plpgsql security definer set search_path=public
as $$
begin
  if not exists(select 1 from public.profiles where id=auth.uid() and is_admin) then raise exception 'Administrator permission required'; end if;
  if p_status not in ('open','reviewing','resolved') then raise exception 'Invalid status'; end if;
  update public.problem_reports set status=p_status where id=p_report_id;
  if not found then raise exception 'Problem report not found'; end if;
  insert into public.audit_log(actor_id,event_type,entity_id,details)
  values(auth.uid(),'problem_report.status_changed',p_report_id,jsonb_build_object('status',p_status));
end $$;
grant execute on function public.set_problem_report_status(uuid,text) to authenticated;
