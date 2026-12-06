import { prisma } from "@/lib/db";
import type { AuthUser } from "@/lib/auth/rbac";

export async function writeAudit(
  orgId: string,
  actor: AuthUser | null,
  action: string,
  entityType: string,
  entityId?: string,
  metadata?: Record<string, unknown>,
) {
  await prisma.auditLog.create({
    data: {
      organizationId: orgId,
      actorId: actor?.id,
      action,
      entityType,
      entityId,
      metadata: metadata ? JSON.stringify(metadata) : null,
    },
  });
}