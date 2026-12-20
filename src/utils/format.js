/**
 * Shared formatting helpers used by both gameplay systems and UI.
 */

/**
 * Format seconds as `MM:SS` (or `MM:SS.cc` when `showMillis` is true).
 * @param {number} seconds
 * @param {{ showMillis?: boolean }} [options]
 */
export function formatTime(seconds, { showMillis = false } = {}) {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  if (showMillis) {
    const totalCentis = Math.floor(safe * 100);
    const mins = Math.floor(totalCentis / 6000);
    const secs = Math.floor((totalCentis % 6000) / 100);
    const centis = totalCentis % 100;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(centis).padStart(2, "0")}`;
  }
  const s = Math.floor(safe);
  const mins = String(Math.floor(s / 60)).padStart(2, "0");
  const rem = String(s % 60).padStart(2, "0");
  return `${mins}:${rem}`;
}

/**
 * Convert a grade key into a display label.
 * @param {string|null|undefined} grade
 */
export function formatGradeLabel(grade) {
  if (!grade) return "—";
  return String(grade).toUpperCase();
}
