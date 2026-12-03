# Deployment checklist

- [ ] Create Supabase project and apply migrations 0001–0005 in order.
- [ ] Create the initial Auth users and profile rows; mark the trusted first administrator with `is_admin=true`.
- [ ] Configure Supabase email/SMTP invitations.
- [ ] Configure `.env.local` and Vercel environment variables.
- [ ] Keep `SUPABASE_SERVICE_ROLE_KEY` server-side only.
- [ ] Configure the hourly `pg_cron` penalty job or a protected external scheduler.
- [ ] Run `npm test` and `npm run build`.
- [ ] Test anonymous read access and anonymous write denial.
- [ ] Test account isolation with all participant accounts.
- [ ] Test peer approval, correction penalties, daily penalties and import.
- [ ] Enable Supabase backups and configure an independent encrypted export destination.
- [ ] Restore a backup into a separate project and verify score totals.
- [ ] Only then point the public domain to the deployment.

A public GitHub repository is source hosting, not a database host. The Supabase project must remain active for authentication and persistent data.
