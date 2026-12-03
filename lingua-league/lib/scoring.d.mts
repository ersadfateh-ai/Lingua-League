export function penaltyForVocabulary(count: number): number;
export function calculateTotalScore(parts: { vocabulary?: number; grammarEntries?: number; approvedExams?: number; penalties?: number; corrections?: number }): number;
export function getLevel(score: number): { abbreviation: string; name: string; minimum: number; index: number; nextMinimum: number };
