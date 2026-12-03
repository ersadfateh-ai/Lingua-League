# Backup and recovery

1. Enable Supabase managed backups appropriate to the project plan.
2. Configure encrypted logical exports to storage outside the primary Supabase project.
3. Never store database dumps or user exports in GitHub.
4. Create a verified backup before schema migrations.
5. Restore to a separate staging project on a recurring schedule.
6. Compare participant count, vocabulary reports, daily penalty ledger, grammar entries, exam states, corrections, vocabulary imports and score totals.
7. Record restore date, operator and verification result.

The app includes a participant JSON export for portability. That export is not a complete database backup and cannot replace managed backups plus a tested restore.

Vercel's deployment filesystem and GitHub commits are not persistent database backups.
