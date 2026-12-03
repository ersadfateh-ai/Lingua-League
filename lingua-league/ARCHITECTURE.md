# Architecture

- Frontend: Next.js App Router + React + TypeScript
- Authentication: Supabase Auth
- Persistent database: Supabase Postgres
- Authorization: PostgreSQL Row Level Security
- Deployment: Vercel
- Source control: GitHub

## Data boundaries
Application source is deployed independently from persistent user records. Deploying a new frontend build does not overwrite Supabase tables. Database changes must be applied through reviewed migrations. Backups must be stored outside the primary database project.

## Score model
`total = vocabulary_count_sum + (grammar_entry_count * 5) + approved_exam_score_sum + penalty_sum`

Pending and rejected exams do not contribute to official scores.

## Level thresholds
BE 100, EL 200, IN 300, UP 500, AD 1,000, PR 2,000, EX 3,000, MA 4,000, ELT 5,000, UL 6,000.

## Trust boundaries
The browser is untrusted. Never trust client-computed scores or participant identity. Critical score, correction, approval, and penalty operations must be performed by database functions or server-side services and protected by RLS.
