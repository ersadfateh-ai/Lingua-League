export function penaltyForVocabulary(count) {
  if (!Number.isInteger(count) || count < 0 || count > 500) throw new RangeError("Vocabulary count must be an integer from 0 to 500");
  if (count >= 40) return 0;
  if (count >= 35) return -2;
  if (count >= 30) return -4;
  if (count >= 15) return -6;
  return -10;
}

export function calculateTotalScore({ vocabulary = 0, grammarEntries = 0, approvedExams = 0, penalties = 0, corrections = 0 }) {
  for (const value of [vocabulary, grammarEntries, approvedExams, penalties, corrections]) {
    if (!Number.isFinite(value)) throw new TypeError("Score components must be finite numbers");
  }
  return vocabulary + grammarEntries * 5 + approvedExams + penalties + corrections;
}

export function getLevel(score) {
  const levels = [
    { abbreviation: "BE", name: "Basic Entry", minimum: 100 },
    { abbreviation: "EL", name: "Elementary", minimum: 200 },
    { abbreviation: "IN", name: "Intermediate", minimum: 300 },
    { abbreviation: "UP", name: "Upper Intermediate", minimum: 500 },
    { abbreviation: "AD", name: "Advanced", minimum: 1000 },
    { abbreviation: "PR", name: "Proficient", minimum: 2000 },
    { abbreviation: "EX", name: "Expert", minimum: 3000 },
    { abbreviation: "MA", name: "Master", minimum: 4000 },
    { abbreviation: "ELT", name: "Elite", minimum: 5000 },
    { abbreviation: "UL", name: "Ultimate", minimum: 6000 }
  ];
  let index = -1;
  levels.forEach((level, i) => { if (score >= level.minimum) index = i; });
  return { ...levels[Math.max(0, index)], index: Math.max(0, index), nextMinimum: levels[Math.min(9, Math.max(0, index + 1))].minimum };
}
