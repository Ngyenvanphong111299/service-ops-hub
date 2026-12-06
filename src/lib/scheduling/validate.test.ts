import { describe, expect, it } from "vitest";
import {
  DEFAULT_WORKING_HOURS,
  validateJobSchedule,
} from "./validate";
import type { ScheduleContext, ScheduledJob } from "./types";

const TZ = "America/Chicago";

function chicagoDate(isoLocal: string): Date {
  return new Date(isoLocal);
}

const hlp102: ScheduledJob = {
  id: "HLP-102",
  technicianId: "alex",
  range: {
    start: chicagoDate("2026-12-07T10:00:00-06:00"),
    end: chicagoDate("2026-12-07T12:00:00-06:00"),
  },
  status: "scheduled",
};

const baseCtx = (jobs: ScheduledJob[] = [hlp102]): ScheduleContext => ({
  workingHours: DEFAULT_WORKING_HOURS,
  bufferMinutes: 30,
  timeOff: [{ technicianId: "blair", date: "2026-12-07" }],
  existingJobs: jobs,
});

describe("validateJobSchedule", () => {
  it("11:00-12:00 overlaps HLP-102", () => {
    const r = validateJobSchedule(
      "alex",
      {
        start: chicagoDate("2026-12-07T11:00:00-06:00"),
        end: chicagoDate("2026-12-07T12:00:00-06:00"),
      },
      baseCtx(),
      TZ,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("DOUBLE_BOOKED");
  });

  it("12:00-13:00 violates 30m buffer after HLP-102", () => {
    const r = validateJobSchedule(
      "alex",
      {
        start: chicagoDate("2026-12-07T12:00:00-06:00"),
        end: chicagoDate("2026-12-07T13:00:00-06:00"),
      },
      baseCtx(),
      TZ,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("BUFFER_VIOLATION");
  });

  it("09:00-10:00 is free for Alex on 2026-12-07", () => {
    const r = validateJobSchedule(
      "alex",
      {
        start: chicagoDate("2026-12-07T09:00:00-06:00"),
        end: chicagoDate("2026-12-07T10:00:00-06:00"),
      },
      baseCtx(),
      TZ,
    );
    expect(r.ok).toBe(true);
  });

  it("Blair cannot be booked on 2026-12-07 (time off)", () => {
    const r = validateJobSchedule(
      "blair",
      {
        start: chicagoDate("2026-12-07T09:00:00-06:00"),
        end: chicagoDate("2026-12-07T10:00:00-06:00"),
      },
      baseCtx([]),
      TZ,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("TECHNICIAN_TIME_OFF");
  });

  it("07:00-08:30 rejected outside working hours", () => {
    const r = validateJobSchedule(
      "alex",
      {
        start: chicagoDate("2026-12-08T07:00:00-06:00"),
        end: chicagoDate("2026-12-08T08:30:00-06:00"),
      },
      baseCtx([]),
      TZ,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("OUTSIDE_WORKING_HOURS");
  });

  it("rejects non-positive duration", () => {
    const r = validateJobSchedule(
      "alex",
      {
        start: chicagoDate("2026-12-08T09:00:00-06:00"),
        end: chicagoDate("2026-12-08T09:00:00-06:00"),
      },
      baseCtx([]),
      TZ,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("INVALID_DURATION");
  });
});