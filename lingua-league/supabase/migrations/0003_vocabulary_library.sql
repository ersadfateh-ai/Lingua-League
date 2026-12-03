create table if not exists public.vocabulary_imports (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.profiles(id) on delete cascade,
  original_filename text not null,
  imported_count integer not null default 0 check (imported_count >= 0),
  created_at timestamptz not null default now()
);
create table if not exists public.vocabulary_items (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.profiles(id) on delete cascade,
  import_id uuid not null references public.vocabulary_imports(id) on delete cascade,
  word text not null check (char_length(trim(word)) between 1 and 120),
  created_at timestamptz not null default now()
);
alter table public.vocabulary_imports enable row level security;
alter table public.vocabulary_items enable row level security;
create policy "public can read vocabulary imports" on public.vocabulary_imports for select to anon, authenticated using (true);
create policy "participants create own imports" on public.vocabulary_imports for insert to authenticated with check (participant_id=auth.uid());
create policy "public can read vocabulary items" on public.vocabulary_items for select to anon, authenticated using (true);
create policy "participants import own vocabulary" on public.vocabulary_items for insert to authenticated with check (participant_id=auth.uid());

create or replace function public.import_vocabulary_batch(p_filename text, p_words text[])
returns uuid language plpgsql security definer set search_path=public
as $$
declare new_import_id uuid; w text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_filename is null or char_length(p_filename)>255 then raise exception 'Invalid file name'; end if;
  if p_words is null or cardinality(p_words)<1 or cardinality(p_words)>5000 then raise exception 'Import must contain 1–5000 words'; end if;
  if not exists(select 1 from public.profiles where id=auth.uid() and lower(language)='german') then
    raise exception 'File import is enabled for the German participant only';
  end if;
  insert into public.vocabulary_imports(participant_id,original_filename,imported_count)
  values(auth.uid(),p_filename,cardinality(p_words)) returning id into new_import_id;
  foreach w in array p_words loop
    if char_length(trim(w))<1 or char_length(trim(w))>120 then raise exception 'Invalid vocabulary item'; end if;
    insert into public.vocabulary_items(participant_id,import_id,word)
    values(auth.uid(),new_import_id,trim(w));
  end loop;
  return new_import_id;
end $$;
revoke all on function public.import_vocabulary_batch(text,text[]) from public, anon;
grant execute on function public.import_vocabulary_batch(text,text[]) to authenticated;
