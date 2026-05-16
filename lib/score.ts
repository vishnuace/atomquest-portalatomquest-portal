export function computeScore(
  uomType: string,
  target: number | null,
  targetDate: string | null,
  actual: number | null,
  actualDate: string | null
): number | null {
  if (uomType === 'numeric_higher' || uomType === 'percent_higher') {
    if (target === null || target === 0 || actual === null) return null;
    return Math.min(Math.round((Number(actual) / Number(target)) * 100), 100);
  }
  if (uomType === 'numeric_lower' || uomType === 'percent_lower') {
    if (target === null || actual === null || Number(actual) === 0) return null;
    return Math.min(Math.round((Number(target) / Number(actual)) * 100), 100);
  }
  if (uomType === 'timeline') {
    if (!targetDate || !actualDate) return null;
    return new Date(actualDate) <= new Date(targetDate) ? 100 : 0;
  }
  if (uomType === 'zero_based') {
    if (actual === null) return null;
    return Number(actual) === 0 ? 100 : 0;
  }
  return null;
}