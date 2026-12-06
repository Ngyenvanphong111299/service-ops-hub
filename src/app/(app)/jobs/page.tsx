import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { can } from "@/lib/auth/rbac";
import { redirect } from "next/navigation";
import { JobCalendar } from "@/components/JobCalendar";
import { CreateJobForm } from "@/components/CreateJobForm";

export default async function JobsPage() {
  const user = await getCurrentUser();
  const dbUser = await prisma.user.findUniqueOrThrow({
    where: { id: user!.id },
  });

  if (user!.role === "customer") redirect("/portal");

  const jobWhere: {
    organizationId: string;
    customerId?: string;
    technicianId?: string;
  } = { organizationId: dbUser.organizationId };
  if (user!.role === "technician" && user!.technicianId) {
    jobWhere.technicianId = user!.technicianId;
  } else if (!can(user!, "job:read_all")) {
    redirect("/portal");
  }

  const [jobs, customers, technicians] = await Promise.all([
    prisma.job.findMany({
      where: jobWhere,
      include: { customer: true, technician: true },
      orderBy: { scheduledStart: "asc" },
    }),
    prisma.customer.findMany({ where: { organizationId: dbUser.organizationId } }),
    prisma.technician.findMany({ where: { organizationId: dbUser.organizationId } }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Job schedule</h1>
      <p className="text-sm text-slate-600 mb-6">
        Shared calendar with 30-minute buffers and Mon–Fri 08:00–17:00 (America/Chicago).
      </p>
      <JobCalendar jobs={jobs.map((j) => ({
        id: j.id,
        code: j.code,
        status: j.status,
        start: j.scheduledStart.toISOString(),
        end: j.scheduledEnd.toISOString(),
        technician: j.technician.name,
        customer: j.customer.name,
      }))} />
      {user!.role === "owner" || user!.role === "office" ? (
        <CreateJobForm
          customers={customers.map((c) => ({ id: c.id, name: c.name }))}
          technicians={technicians.map((t) => ({ id: t.id, name: t.name }))}
        />
      ) : null}
    </div>
  );
}