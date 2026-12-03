import assert from "node:assert/strict";
import { penaltyForVocabulary, calculateTotalScore, getLevel } from "../lib/scoring.mjs";
import { readFileSync } from "node:fs";

const penaltyCases = [[0,-10],[14,-10],[15,-6],[29,-6],[30,-4],[34,-4],[35,-2],[39,-2],[40,0],[41,0],[500,0]];
for (const [count, expected] of penaltyCases) assert.equal(penaltyForVocabulary(count), expected, `penalty boundary ${count}`);
assert.throws(() => penaltyForVocabulary(-1), RangeError);
assert.throws(() => penaltyForVocabulary(501), RangeError);
assert.throws(() => penaltyForVocabulary(1.5), RangeError);
assert.equal(calculateTotalScore({ vocabulary: 40, grammarEntries: 2, approvedExams: 30, penalties: -4, corrections: -6 }), 70);
assert.equal(calculateTotalScore({ vocabulary: 0, grammarEntries: 0, approvedExams: 0, penalties: -10 }), -10);
assert.equal(getLevel(99).abbreviation, "BE");
assert.equal(getLevel(100).abbreviation, "BE");
assert.equal(getLevel(200).abbreviation, "EL");
assert.equal(getLevel(6000).abbreviation, "UL");
const migrations = [
  "0001_initial_schema.sql", "0002_production_workflows.sql", "0003_vocabulary_library.sql",
  "0004_problem_reports_and_date_guard.sql", "0005_race_safety.sql", "0006_exam_limits.sql", "0007_privilege_hardening.sql"
].map(name => readFileSync(new URL(`../supabase/migrations/${name}`, import.meta.url), "utf8"));
const allSql = migrations.join("\n");
for (const required of ["unique(participant_id, local_date)", "approve_exam", "correct_daily_report", "apply_missing_daily_penalties", "import_vocabulary_batch", "reject_exam", "set_problem_report_status", "pg_advisory_xact_lock", "enable row level security", "grant update(display_name, timezone, avatar_url)", "revoke insert, update, delete on table public.vocabulary_items"]) {
  assert.ok(allSql.toLowerCase().includes(required.toLowerCase()), `migration contract missing: ${required}`);
}
assert.ok(allSql.includes("status='pending'"), "exam approval must only process pending scores");
assert.ok(allSql.includes("p_new_count,-6"), "correction must charge -6");
console.log(`PASS: ${penaltyCases.length} penalty boundary cases, invalid input checks, score arithmetic, level thresholds and migration contract checks.`);
