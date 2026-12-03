# Setup and first deployment

## 1. Create Supabase project
Create a Supabase project. In SQL Editor, apply these migrations in order:
1. `0001_initial_schema.sql`
2. `0002_production_workflows.sql`
3. `0003_vocabulary_library.sql`
4. `0004_problem_reports_and_date_guard.sql`
5. `0005_race_safety.sql`

Do not skip a migration. If applying to a project that already ran earlier versions, use the migrations that have not yet been applied; do not blindly re-run table/policy creation SQL.

## 2. Create first two participants
In Supabase Dashboard → Authentication → Users, create or invite ERSAD and ISMAIL. Copy their Auth UUIDs, then run (replace both UUID placeholders):

```sql
insert into public.profiles(id, display_name, language, timezone, is_admin)
values
('AUTH_UUID_FOR_ERSAD','ERSAD','English','Asia/Kabul',true),
('AUTH_UUID_FOR_ISMAIL','ISMAIL','German','Europe/Zurich',false);
```

ERSAD is the initial administrator. The database rejects a fourth participant. The administrator can invite one more person from the app. Invitations require Supabase email delivery/SMTP to be configured.

## 3. Configure environment variables
Copy `.env.example` to `.env.local`:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — server only, never exposed to browser code

The service-role key is required for the administrator invitation API. Never add `NEXT_PUBLIC_` to it.

## 4. Schedule missing-report penalties
Enable the `pg_cron` extension if it is available on your Supabase plan, then schedule the job once:

```sql
select cron.schedule(
  'lingua-daily-penalties',
  '0 * * * *',
  'select public.apply_missing_daily_penalties()'
);
```

The job evaluates each participant's previous local calendar day. A unique participant/date key prevents duplicate penalties. Confirm the job is running in Supabase Cron/Logs. If `pg_cron` is unavailable, use an external scheduler to call a protected server-side job; do not expose the function to anonymous users.

## 5. Local test and build
```bash
npm install
npm test
npm run build
npm run dev
```

## 6. Deploy to GitHub + Vercel
Push the complete project folder to GitHub, import the repository in Vercel, and set the same three environment variables in Vercel. `SUPABASE_SERVICE_ROLE_KEY` must be stored as a server-side environment variable only. Redeploy after setting variables.

## 7. Verify before public launch
- Confirm anonymous visitors can view the standings but cannot insert records.
- Sign in as two different participants and verify they cannot modify each other's data.
- Verify self-approval is rejected and peer approval succeeds only once.
- Verify correction always records -6 and cannot be applied to another user's report.
- Verify the missing-report cron does not duplicate penalties.
- Verify the third invitation works and a fourth participant is blocked.
- Verify file import preserves German umlauts and rejects files over 5 MB / batches over 5,000 words.
- Restore a database backup into a separate project and reconcile totals.

## 8. Email invitation caveat
Supabase email delivery must be configured for invitation links. Without valid SMTP/email settings, the administrator invite workflow cannot be considered operational.
