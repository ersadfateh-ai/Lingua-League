# Security and privacy model

The public website deliberately exposes display names, language, activity summaries and competition scores. Do not place personal contact information, private notes or sensitive details in public records.

## Controls implemented
- Supabase Auth; no open self-registration in the app
- Admin-only server-side invitation route using `SUPABASE_SERVICE_ROLE_KEY`
- Service-role secret is not referenced by client components
- PostgreSQL Row Level Security
- Maximum three profiles enforced by a database trigger with an advisory transaction lock
- Daily report uniqueness by participant/date
- Server-side/database score-affecting RPCs
- Peer exam approval with self-approval prevention and row locking
- Correction RPC with immutable correction/audit inserts and fixed -6 penalty
- Missing-report penalty ledger with unique participant/date and idempotent insertion
- Atomic vocabulary batch import

## Required operational controls
- Configure strong Supabase Auth settings and SMTP
- Restrict Supabase dashboard access to trusted administrators
- Rotate service-role credentials if exposed
- Enable backups and test restore regularly
- Review RLS policies after every schema change
- Add rate limiting/WAF protection at the deployment edge
- Run dependency scanning and an independent security review before high-stakes use

No application can be guaranteed to have zero vulnerabilities. The source test suite does not replace live authorization tests or a security audit.
