-- Column-level grants prevent participants from changing admin privileges or learning language.
revoke update on table public.profiles from anon, authenticated;
grant update(display_name, timezone, avatar_url) on table public.profiles to authenticated;

-- Vocabulary words can only enter through the atomic, validated import RPC.
revoke insert, update, delete on table public.vocabulary_imports from anon, authenticated;
revoke insert, update, delete on table public.vocabulary_items from anon, authenticated;

-- Score-bearing and audit history remains immutable to ordinary clients.
revoke update, delete on table public.daily_reports from anon, authenticated;
revoke update, delete on table public.grammar_entries from anon, authenticated;
revoke update, delete on table public.exam_submissions from anon, authenticated;
revoke insert, update, delete on table public.daily_penalties from anon, authenticated;
revoke insert, update, delete on table public.report_corrections from anon, authenticated;
revoke insert, update, delete on table public.audit_log from anon, authenticated;
