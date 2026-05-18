import type { GoalSheetStatus, GoalStatus } from "@prisma/client";

const SHEET_TONES: Record<GoalSheetStatus, string> = {
  DRAFT: "pill-gray",
  SUBMITTED: "pill-blue",
  RETURNED: "pill-amber",
  APPROVED: "pill-green",
  LOCKED: "pill-brand",
};

const SHEET_LABELS: Record<GoalSheetStatus, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  RETURNED: "Returned for rework",
  APPROVED: "Approved",
  LOCKED: "Locked",
};

const GOAL_TONES: Record<GoalStatus, string> = {
  NOT_STARTED: "pill-gray",
  ON_TRACK: "pill-blue",
  COMPLETED: "pill-green",
};

const GOAL_LABELS: Record<GoalStatus, string> = {
  NOT_STARTED: "Not Started",
  ON_TRACK: "On Track",
  COMPLETED: "Completed",
};

export function SheetStatusPill({ status }: { status: GoalSheetStatus }) {
  return <span className={SHEET_TONES[status]}>{SHEET_LABELS[status]}</span>;
}

export function GoalStatusPill({ status }: { status: GoalStatus }) {
  return <span className={GOAL_TONES[status]}>{GOAL_LABELS[status]}</span>;
}
