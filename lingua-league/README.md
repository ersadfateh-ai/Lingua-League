# Lingua League

**A public language-learning competition platform.** The public landing screen shows the league table; only invited participant accounts can submit learning records or approve another participant's exam.

## Technology
- Next.js 15 + React 19 + TypeScript
- Supabase Auth + PostgreSQL + Row Level Security
- Vercel deployment; GitHub source control

## Included workflows
- Public standings and public learning score visibility
- Participant sign-in; administrator-issued email invitations
- Database-enforced maximum of three participants
- Daily vocabulary reports (one per participant/local date)
- Daily target penalties and an idempotent missing-report penalty ledger
- Grammar entries (+5 points each)
- Exam submissions (0–50) and one-time peer approval; self-approval blocked
- Daily report correction via database transaction (-6 points per correction)
- German vocabulary file import (TXT/CSV, UTF-8, max 5,000 words per batch)
- Level progress rings, score breakdown and leaderboard
- Theme selection, password update, time-zone setting, JSON data export
- Problem reports, program rules and data-safety information
- Database migrations, setup, deployment, security and recovery documentation

## Required setup — not optional
A GitHub repository alone cannot provide persistent authentication or a database. Create a Supabase project, apply all seven SQL migrations in order, configure environment variables and set up the scheduled penalty job. The detailed steps are in `SETUP.md`.

## Local development
1. Install Node.js 20.9 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and configure the Supabase values.
4. Apply `supabase/migrations/0001` through `0007` in filename order.
5. Run `npm test`.
6. Run `npm run build`.
7. Run `npm run dev`.

## Public data notice
This is intentionally a public league. Participant display names, learning language, vocabulary activity, grammar entries, exam statuses, corrections and scores are visible to visitors. Never store private notes, personal contact details or sensitive information in public fields.

## Production gate
Do not call this deployment production-ready until `npm run build` passes, all migrations apply cleanly, RLS is tested with anonymous and multiple participant accounts, cron runs idempotently, invitations work, and a database restore has been successfully tested. A source-code test is not a live database/security test.

## Never commit
- `.env.local` or any real credentials
- Supabase service-role key
- passwords, recovery codes, user exports or database backups

## Continuous quality gate
GitHub Actions runs the source tests and production build on pushes and pull requests. The workflow does not replace live Supabase authorization, scheduled-job, invitation or restore tests.
