import { prisma } from "@/lib/db";
import { DEFAULT_WORKING_HOURS, validateJobSchedule } from "@/lib/scheduling/validate";
import type { ScheduleContext, ScheduledJob } from "@/lib/scheduling/types";

export async function buildScheduleContext(
  orgId: string,
  excludeJobId?: string,
): Promise<{ ctx: ScheduleContext; timeZone: string }> {
  const org = await prisma.organization.findUniqueOrThrow({ where: { id: orgId } });
  const jobs = await prisma.job.findMany({
    where: { organizationId: orgId, status: { not: "cancelled" } },
  });
  const timeOff = await prisma.timeOff.findMany({ where: { organizationId: orgId } });

  const existingJobs: ScheduledJob[] = jobs.map((j) => ({
    id: j.id,
    technicianId: j.technicianId,
    range: { start: j.scheduledStart, end: j.scheduledEnd },
    status: j.status as ScheduledJob["status"],
  }));

  return {
    timeZone: org.timezone,
    ctx: {
      workingHours: DEFAULT_WORKING_HOURS,
      bufferMinutes: org.bufferMinutes,
      timeOff: timeOff.map((t) => ({
        technicianId: t.technicianId,
        date: t.date,
      })),
      existingJobs,
      excludeJobId,
    },
  };
}

export async function assertValidSchedule(
  orgId: string,
  technicianId: string,
  start: Date,
  end: Date,
  excludeJobId?: string,
) {
  const { ctx, timeZone } = await buildScheduleContext(orgId, excludeJobId);
  const result = validateJobSchedule(
    technicianId,
    { start, end },
    ctx,
    timeZone,
  );
  if (!result.ok) {
    const err = new Error(result.message);
    (err as Error & { code: string; status: number }).code = result.code;
    (err as Error & { status: number }).status = 409;
    throw err;
  }
}