import type {
  ScheduleContext,
  ScheduleValidationResult,
  TimeRange,
  WorkingHours,
} from "./types";

function rangesOverlap(a: TimeRange, b: TimeRange): boolean {
  return a.start < b.end && b.start < a.end;
}

/** Required idle time after `prior` ends before `next` may start. */
function bufferViolationAfterPrior(
  prior: TimeRange,
  next: TimeRange,
  bufferMs: number,
): boolean {
  if (next.start.getTime() < prior.end.getTime()) {
    return false;
  }
  const gapMs = next.start.getTime() - prior.end.getTime();
  return gapMs < bufferMs;
}

export function durationMinutes(range: TimeRange): number {
  return (range.end.getTime() - range.start.getTime()) / 60_000;
}

export function isWithinWorkingHours(
  range: TimeRange,
  workingHours: WorkingHours[],
  timeZone: string,
): boolean {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  });
  const parts = formatter.formatToParts(range.start);
  const weekday = parts.find((p) => p.type === "weekday")?.value;
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const dayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const dow = dayMap[weekday ?? "Mon"];
  const startMin = hour * 60 + minute;

  const endParts = formatter.formatToParts(range.end);
  const endHour = Number(endParts.find((p) => p.type === "hour")?.value ?? 0);
  const endMinute = Number(endParts.find((p) => p.type === "minute")?.value ?? 0);
  const endMin = endHour * 60 + endMinute;

  const dayHours = workingHours.filter((w) => w.dayOfWeek === dow);
  if (dayHours.length === 0) return false;

  return dayHours.some(
    (w) => startMin >= w.startMinutes && endMin <= w.endMinutes,
  );
}

function formatDateInTz(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function validateJobSchedule(
  technicianId: string,
  range: TimeRange,
  ctx: ScheduleContext,
  timeZone = "America/Chicago",
): ScheduleValidationResult {
  const duration = durationMinutes(range);
  if (duration <= 0) {
    return { ok: false, code: "INVALID_DURATION", message: "Duration must be positive" };
  }

  if (!isWithinWorkingHours(range, ctx.workingHours, timeZone)) {
    return {
      ok: false,
      code: "OUTSIDE_WORKING_HOURS",
      message: "Job is outside working hours",
    };
  }

  const dateStr = formatDateInTz(range.start, timeZone);
  const onTimeOff = ctx.timeOff.some(
    (t) => t.technicianId === technicianId && t.date === dateStr,
  );
  if (onTimeOff) {
    return {
      ok: false,
      code: "TECHNICIAN_TIME_OFF",
      message: "Technician is on time off",
    };
  }

  const activeJobs = ctx.existingJobs.filter(
    (j) =>
      j.technicianId === technicianId &&
      j.status !== "cancelled" &&
      j.id !== ctx.excludeJobId,
  );

  const bufferMs = ctx.bufferMinutes * 60_000;

  for (const job of activeJobs) {
    if (rangesOverlap(range, job.range)) {
      return {
        ok: false,
        code: "DOUBLE_BOOKED",
        message: "Technician is double-booked",
      };
    }
    if (bufferViolationAfterPrior(job.range, range, bufferMs)) {
      return {
        ok: false,
        code: "BUFFER_VIOLATION",
        message: "Insufficient buffer between jobs",
      };
    }
  }

  return { ok: true };
}

export const DEFAULT_WORKING_HOURS: WorkingHours[] = [
  { dayOfWeek: 1, startMinutes: 8 * 60, endMinutes: 17 * 60 },
  { dayOfWeek: 2, startMinutes: 8 * 60, endMinutes: 17 * 60 },
  { dayOfWeek: 3, startMinutes: 8 * 60, endMinutes: 17 * 60 },
  { dayOfWeek: 4, startMinutes: 8 * 60, endMinutes: 17 * 60 },
  { dayOfWeek: 5, startMinutes: 8 * 60, endMinutes: 17 * 60 },
];