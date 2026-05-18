import { prisma } from "./prisma";
import type { Cycle, Quarter } from "@prisma/client";

export async function getActiveCycle(): Promise<Cycle | null> {
  return prisma.cycle.findFirst({ where: { active: true } });
}

export function quarterIsOpen(cycle: Cycle, q: Quarter): boolean {
  switch (q) {
    case "Q1":
      return cycle.q1Open;
    case "Q2":
      return cycle.q2Open;
    case "Q3":
      return cycle.q3Open;
    case "Q4":
      return cycle.q4Open;
  }
}

export const QUARTER_LABEL: Record<Quarter, string> = {
  Q1: "Q1 — July",
  Q2: "Q2 — October",
  Q3: "Q3 — January",
  Q4: "Q4 / Annual — March/April",
};

export const QUARTERS: Quarter[] = ["Q1", "Q2", "Q3", "Q4"];
