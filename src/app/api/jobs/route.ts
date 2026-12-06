import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { can } from "@/lib/auth/rbac";
import { jsonError } from "@/lib/api/errors";
import { prisma } from "@/lib/db";
import { createJob } from "@/lib/services/job-service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);

  const dbUser = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
  });

  const where: { organizationId: string; customerId?: string; technicianId?: string } = {
    organizationId: dbUser.organizationId,
  };

  if (user.role === "customer" && user.customerId) {
    where.customerId = user.customerId;
  } else if (user.role === "technician" && user.technicianId) {
    where.technicianId = user.technicianId;
  } else if (!can(user, "job:read_all")) {
    return jsonError("Forbidden", 403);
  }

  const jobs = await prisma.job.findMany({
    where,
    include: {
      customer: true,
      technician: true,
      invoice: true,
    },
    orderBy: { scheduledStart: "asc" },
  });

  return NextResponse.json({ jobs });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);

  const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  const body = (await req.json()) as {
    customerId: string;
    technicianId: string;
    scheduledStart: string;
    scheduledEnd: string;
    addressId?: string;
    notes?: string;
  };

  try {
    const job = await createJob(
      dbUser.organizationId,
      {
        customerId: body.customerId,
        technicianId: body.technicianId,
        scheduledStart: new Date(body.scheduledStart),
        scheduledEnd: new Date(body.scheduledEnd),
        addressId: body.addressId,
        notes: body.notes,
      },
      user,
    );
    return NextResponse.json({ job }, { status: 201 });
  } catch (e) {
    const err = e as Error & { code?: string; status?: number };
    if (err.status === 409 || err.code) {
      return jsonError(err.message, err.status ?? 409, err.code);
    }
    throw e;
  }
}