import type { Goal, UomType } from "@prisma/client";

// Returns progress score as a 0..1 fraction (UI may render as %).
export function computeProgress(
  uom: UomType,
  target: string,
  actual: string | null | undefined,
): number {
  if (actual === null || actual === undefined || actual === "") return 0;
  switch (uom) {
    case "MIN_NUMERIC":
    case "MIN_PERCENT": {
      const t = parseFloat(target);
      const a = parseFloat(actual);
      if (!isFinite(t) || t === 0 || !isFinite(a)) return 0;
      return Math.max(0, Math.min(1.5, a / t));
    }
    case "MAX_NUMERIC":
    case "MAX_PERCENT": {
      const t = parseFloat(target);
      const a = parseFloat(actual);
      if (!isFinite(a) || a === 0 || !isFinite(t)) return 0;
      return Math.max(0, Math.min(1.5, t / a));
    }
    case "TIMELINE": {
      // Target = deadline date (ISO). Actual = completion date (ISO).
      const deadline = new Date(target);
      const done = new Date(actual);
      if (isNaN(deadline.getTime()) || isNaN(done.getTime())) return 0;
      return done.getTime() <= deadline.getTime() ? 1 : 0;
    }
    case "ZERO": {
      const a = parseFloat(actual);
      return a === 0 ? 1 : 0;
    }
    default:
      return 0;
  }
}

export function weightedSheetScore(
  goals: Pick<Goal, "uom" | "targetValue" | "currentAchievement" | "weightage">[],
): number {
  if (goals.length === 0) return 0;
  const totalWeight = goals.reduce((s, g) => s + g.weightage, 0);
  if (totalWeight === 0) return 0;
  const sum = goals.reduce(
    (acc, g) => acc + computeProgress(g.uom, g.targetValue, g.currentAchievement) * g.weightage,
    0,
  );
  return sum / totalWeight;
}

export const UOM_LABELS: Record<UomType, string> = {
  MIN_NUMERIC: "Min (Numeric)",
  MIN_PERCENT: "Min (%)",
  MAX_NUMERIC: "Max (Numeric)",
  MAX_PERCENT: "Max (%)",
  TIMELINE: "Timeline",
  ZERO: "Zero-based",
};

export const UOM_DESCRIPTIONS: Record<UomType, string> = {
  MIN_NUMERIC: "Higher is better. Score = Achievement ÷ Target",
  MIN_PERCENT: "Higher is better. Score = Achievement ÷ Target",
  MAX_NUMERIC: "Lower is better. Score = Target ÷ Achievement",
  MAX_PERCENT: "Lower is better. Score = Target ÷ Achievement",
  TIMELINE: "Date-based. 100% if completed on or before deadline",
  ZERO: "Zero = success. 100% if Actual = 0, else 0%",
};
