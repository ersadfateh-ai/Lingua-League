# Acceptance test plan

- Two and three participant account isolation
- Third participant invitation and maximum participant cap
- Daily report uniqueness by participant/date
- Every vocabulary penalty boundary: 0, 14, 15, 29, 30, 34, 35, 39, 40, 41
- Grammar empty title rejection and +5 points
- Exam score boundaries 0 and 50; reject -1 and 51
- Pending exam excluded from score
- Self-approval rejected; peer approval succeeds exactly once
- Approved score included exactly once
- Time-zone day boundary for Asia/Kabul and Europe/Zurich
- Missing-report penalty idempotency
- Correction -6 and immutable audit record
- Unauthorized writes to another participant rejected
- Database backup restore and score reconciliation
- Build succeeds with `npm run build`
