import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { canReadInvoice } from "@/lib/auth/rbac";
import { jsonError } from "@/lib/api/errors";
import { prisma } from "@/lib/db";
import { balanceDueCents } from "@/lib/money/invoice";
import { linesFromDb } from "@/lib/services/invoice-service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);

  const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  const invoices = await prisma.invoice.findMany({
    where: { organizationId: dbUser.organizationId },
    include: { lines: true, payments: true, customer: true },
    orderBy: { createdAt: "desc" },
  });

  const visible = invoices.filter((inv) => canReadInvoice(user, inv.customerId));

  return NextResponse.json({
    invoices: visible.map((inv) => ({
      ...inv,
      balanceDueCents: balanceDueCents({
        lines: linesFromDb(inv.lines),
        discountCents: inv.discountCents,
        status: inv.status as "issued",
        payments: inv.payments.map((p) => ({
          amountCents: p.amountCents,
          paidAt: p.paidAt,
        })),
      }),
    })),
  });
}