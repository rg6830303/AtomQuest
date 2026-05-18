import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";

export async function logAudit(args: {
  actorId: string;
  action: string;
  entity: string;
  entityId: string;
  meta?: Prisma.InputJsonValue;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: args.actorId,
      action: args.action,
      entity: args.entity,
      entityId: args.entityId,
      meta: args.meta ?? undefined,
    },
  });
}
