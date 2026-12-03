create or replace function public.enforce_participant_limit()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  perform pg_advisory_xact_lock(7142026);
  if (select count(*) from public.profiles) >= 3 then
    raise exception 'This league is limited to three participants';
  end if;
  return new;
end $$;
revoke all on function public.apply_missing_daily_penalties() from public, anon, authenticated;
revoke all on function public.enforce_participant_limit() from public, anon, authenticated;
