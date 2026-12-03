-- Exactly one official submission per participant and exam prevents scores exceeding the 200-point exam cap.
create unique index if not exists exam_submissions_participant_exam_unique
on public.exam_submissions(participant_id, exam_name);

create or replace function public.reject_exam(p_exam_id uuid)
returns void language plpgsql security definer set search_path=public
as $$
declare e public.exam_submissions;
begin
  select * into e from public.exam_submissions where id=p_exam_id for update;
  if not found then raise exception 'Exam not found'; end if;
  if e.status <> 'pending' then raise exception 'This exam is no longer pending'; end if;
  if e.participant_id = auth.uid() then raise exception 'Self-review is not allowed'; end if;
  if not exists(select 1 from public.profiles where id=auth.uid()) then raise exception 'Participant profile required'; end if;
  update public.exam_submissions set status='rejected', approved_by=auth.uid(), approved_at=now() where id=p_exam_id and status='pending';
  if not found then raise exception 'Exam was already processed'; end if;
  insert into public.audit_log(actor_id,event_type,entity_id,details)
  values(auth.uid(),'exam.rejected',p_exam_id,jsonb_build_object('score',e.score,'exam_name',e.exam_name));
end $$;
grant execute on function public.reject_exam(uuid) to authenticated;
