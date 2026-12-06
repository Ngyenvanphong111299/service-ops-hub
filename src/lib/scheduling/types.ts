export type TimeRange = {
  start: Date;
  end: Date;
};

export type ScheduledJob = {
  id: string;
  technicianId: string;
  range: TimeRange;
  status: "scheduled" | "in_progress" | "completed" | "cancelled";
};

export type WorkingHours = {
  /** 0 = Sunday … 6 = Saturday */
  dayOfWeek: number;
  startMinutes: number; // minutes from midnight
  endMinutes: number;
};

export type TechnicianTimeOff = {
  technicianId: string;
  date: string; // YYYY-MM-DD in org timezone
};

export type ScheduleContext = {
  workingHours: WorkingHours[];
  bufferMinutes: number;
  timeOff: TechnicianTimeOff[];
  existingJobs: ScheduledJob[];
  excludeJobId?: string;
};

export type ScheduleValidationResult =
  | { ok: true }
  | { ok: false; code: string; message: string };