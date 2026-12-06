import { prisma } from "@/lib/db";
import { dashboardMetrics, type SeedLedger } from "@/lib/dashboard/metrics";
import { linesFromDb } from "./invoice-service";
import { now } from "@/lib/clock";

export async function getDashboardForOrg(orgId: string) {
  const org = await prisma.organization.findUniqueOrThrow({ where: { id: orgId } });

  const [payments, invoices, jobs, inventory] = await Promise.all([
    prisma.payment.findMany({
      where: { invoice: { organizationId: orgId } },
    }),
    prisma.invoice.findMany({
      where: { organizationId: orgId },
      include: { lines: true, payments: true },
    }),
    prisma.job.findMany({ where: { organizationId: orgId } }),
    prisma.part.findMany({ where: { organizationId: orgId } }),
  ]);

  const ledger: SeedLedger = {
    payments: payments.map((p) => ({
      id: p.id,
      amountCents: p.amountCents,
      paidAt: p.paidAt,
    })),
    invoices: invoices.map((inv) => ({
      id: inv.id,
      number: inv.number,
      customerId: inv.customerId,
      issuedAt: inv.issuedAt ?? inv.createdAt,
      lines: linesFromDb(inv.lines),
      discountCents: inv.discountCents,
      status: inv.status as SeedLedger["invoices"][0]["status"],
      payments: inv.payments.map((p) => ({
        amountCents: p.amountCents,
        paidAt: p.paidAt,
      })),
    })),
    jobs: jobs.map((j) => ({
      id: j.id,
      technicianId: j.technicianId,
      status: j.status,
      completedAt: j.completedAt,
    })),
    inventory: inventory.map((p) => ({
      sku: p.sku,
      quantityOnHand: p.quantityOnHand,
    })),
    lowStockThreshold: org.lowStockThreshold,
  };

  return dashboardMetrics(ledger, now());
}