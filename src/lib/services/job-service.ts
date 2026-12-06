import { prisma } from "@/lib/db";
import { applyDeductions, InventoryError } from "@/lib/inventory/deduct";
import { assertCan, canUpdateJobStatus } from "@/lib/auth/rbac";
import type { AuthUser } from "@/lib/auth/rbac";
import { assertValidSchedule } from "./schedule-service";
import { writeAudit } from "./audit";

export async function createJob(
  orgId: string,
  data: {
    customerId: string;
    technicianId: string;
    scheduledStart: Date;
    scheduledEnd: Date;
    addressId?: string;
    notes?: string;
  },
  actor: AuthUser,
) {
  assertCan(actor, "job:create");
  await assertValidSchedule(
    orgId,
    data.technicianId,
    data.scheduledStart,
    data.scheduledEnd,
  );

  const count = await prisma.job.count({ where: { organizationId: orgId } });
  const code = `HLP-${200 + count}`;

  return prisma.job.create({
    data: {
      code,
      status: "scheduled",
      organizationId: orgId,
      customerId: data.customerId,
      technicianId: data.technicianId,
      addressId: data.addressId,
      scheduledStart: data.scheduledStart,
      scheduledEnd: data.scheduledEnd,
      notes: data.notes,
      demoFake: true,
    },
  });
}

export async function completeJob(
  jobId: string,
  partUsages: { sku: string; quantity: number }[],
  actor: AuthUser,
  overrideReason?: string,
) {
  const job = await prisma.job.findUniqueOrThrow({
    where: { id: jobId },
    include: { partUsages: { include: { part: true } } },
  });

  if (!canUpdateJobStatus(actor, job.technicianId)) {
    const err = new Error("Forbidden");
    (err as Error & { code: string }).code = "FORBIDDEN";
    throw err;
  }

  const parts = await prisma.part.findMany({
    where: { organizationId: job.organizationId },
  });

  try {
    const nextStock = applyDeductions(
      parts.map((p) => ({ sku: p.sku, quantityOnHand: p.quantityOnHand })),
      partUsages,
      {
        allowNegative: Boolean(overrideReason),
        overrideReason,
      },
    );

    await prisma.$transaction(async (tx) => {
      for (const row of nextStock) {
        await tx.part.updateMany({
          where: { organizationId: job.organizationId, sku: row.sku },
          data: { quantityOnHand: row.quantityOnHand },
        });
      }
      for (const u of partUsages) {
        const part = parts.find((p) => p.sku === u.sku);
        if (!part) continue;
        await tx.jobPartUsage.create({
          data: { jobId: job.id, partId: part.id, quantity: u.quantity },
        });
      }
      await tx.job.update({
        where: { id: job.id },
        data: {
          status: "completed",
          completedAt: new Date(),
        },
      });
    });
  } catch (e) {
    if (e instanceof InventoryError && e.code === "INSUFFICIENT_STOCK") {
      await writeAudit(
        job.organizationId,
        actor,
        "inventory.denied",
        "job",
        job.id,
        { error: e.message },
      );
    }
    throw e;
  }

  if (overrideReason) {
    await writeAudit(job.organizationId, actor, "inventory.override", "job", job.id, {
      reason: overrideReason,
      partUsages,
    });
  }

  await writeAudit(job.organizationId, actor, "job.completed", "job", job.id);
}