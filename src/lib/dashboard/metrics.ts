import { balanceDueCents, computeInvoice, sumPaymentsCents } from "@/lib/money/invoice";
import type { InvoiceLedger, PaymentInput } from "@/lib/money/types";
import type { PartStock } from "@/lib/inventory/deduct";

export type SeedPayment = PaymentInput & { id: string };

export type SeedInvoice = InvoiceLedger & {
  id: string;
  number: string;
  issuedAt: Date;
  customerId: string;
};

export type SeedJob = {
  id: string;
  completedAt: Date | null;
  status: string;
  technicianId: string;
};

export type SeedLedger = {
  payments: SeedPayment[];
  invoices: SeedInvoice[];
  jobs: SeedJob[];
  inventory: PartStock[];
  lowStockThreshold: number;
};

export type DashboardMetrics = {
  revenueCollectedDecemberCents: number;
  revenueCollectedNovemberCents: number;
  accountsReceivableCents: number;
  jobsCompletedDecember: number;
  lowStockSkus: string[];
  technicianUtilization: Record<string, number>;
};

const CHICAGO = "America/Chicago";

function monthYearInChicago(d: Date): { month: number; year: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CHICAGO,
    month: "numeric",
    year: "numeric",
  }).formatToParts(d);
  return {
    month: Number(parts.find((p) => p.type === "month")?.value ?? 1),
    year: Number(parts.find((p) => p.type === "year")?.value ?? 2026),
  };
}

export function dashboardMetrics(
  ledger: SeedLedger,
  now: Date,
): DashboardMetrics {
  const { month: nowMonth, year: nowYear } = monthYearInChicago(now);

  let revenueCollectedDecemberCents = 0;
  let revenueCollectedNovemberCents = 0;

  for (const p of ledger.payments) {
    const { month, year } = monthYearInChicago(p.paidAt);
    if (year === nowYear && month === 12) {
      revenueCollectedDecemberCents += p.amountCents;
    }
    if (year === 2026 && month === 11) {
      revenueCollectedNovemberCents += p.amountCents;
    }
  }

  let accountsReceivableCents = 0;
  for (const inv of ledger.invoices) {
    if (inv.status === "void" || inv.status === "draft") continue;
    accountsReceivableCents += balanceDueCents(inv);
  }

  let jobsCompletedDecember = 0;
  for (const job of ledger.jobs) {
    if (job.status !== "completed" || !job.completedAt) continue;
    const { month, year } = monthYearInChicago(job.completedAt);
    if (year === nowYear && month === nowMonth) jobsCompletedDecember++;
  }

  const lowStockSkus = ledger.inventory
    .filter((p) => p.quantityOnHand < ledger.lowStockThreshold)
    .map((p) => p.sku);

  const techIds = [...new Set(ledger.jobs.map((j) => j.technicianId))];
  const technicianUtilization: Record<string, number> = {};
  for (const tid of techIds) {
    const completed = ledger.jobs.filter(
      (j) => j.technicianId === tid && j.status === "completed",
    ).length;
    technicianUtilization[tid] = completed;
  }

  return {
    revenueCollectedDecemberCents,
    revenueCollectedNovemberCents,
    accountsReceivableCents,
    jobsCompletedDecember,
    lowStockSkus,
    technicianUtilization,
  };
}

/** Exported for tests that need invoice AR without full ledger */
export function totalArFromInvoices(invoices: SeedInvoice[]): number {
  return invoices.reduce((s, inv) => {
    if (inv.status === "void" || inv.status === "draft") return s;
    return s + balanceDueCents(inv);
  }, 0);
}

export { computeInvoice, sumPaymentsCents };