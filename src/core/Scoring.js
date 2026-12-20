/**
 * Pure end-of-level scoring rules.
 *
 * - GOLD:   every crystal collected AND finished within par time
 * - SILVER: at least half of the crystals collected (or a level with no crystals)
 * - BRONZE: any other clear
 */
export const GRADE = Object.freeze({
  GOLD: "gold",
  SILVER: "silver",
  BRONZE: "bronze"
});

export const GRADE_RANK = Object.freeze({
  [GRADE.BRONZE]: 1,
  [GRADE.SILVER]: 2,
  [GRADE.GOLD]: 3
});

export const GRADE_HINTS = Object.freeze({
  gold: "All crystals collected within par time.",
  silver: "Collect at least half the crystals to earn Silver. Gold needs every crystal and a sub-par time.",
  bronze: "Collect crystals and beat par time to improve your rank."
});

/**
 * @param {{ crystals?: number, totalCrystals?: number, timeSeconds?: number, parTime?: number }} input
 * @returns {"gold"|"silver"|"bronze"}
 */
export function computeGrade({ crystals = 0, totalCrystals = 0, timeSeconds = 0, parTime = 90 } = {}) {
  const collected = Math.max(0, Math.min(totalCrystals, crystals));
  const withinPar = timeSeconds <= parTime;

  if (collected >= totalCrystals && withinPar) {
    return GRADE.GOLD;
  }
  if (totalCrystals === 0 || collected >= Math.ceil(totalCrystals / 2)) {
    return GRADE.SILVER;
  }
  return GRADE.BRONZE;
}

/**
 * Compare two grades and return the better one.
 */
export function bestGrade(a, b) {
  const rankA = GRADE_RANK[a] || 0;
  const rankB = GRADE_RANK[b] || 0;
  return rankB > rankA ? b : a;
}
