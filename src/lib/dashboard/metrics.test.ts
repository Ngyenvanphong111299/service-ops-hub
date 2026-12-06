import { describe, expect, it } from "vitest";
import { dashboardMetrics } from "./metrics";
import type { SeedLedger } from "./metrics";
import { INV_100_LINES, INV_101_LINES } from "../fixtures/seed-ledger-fixture";

const now = new Date("2026-12-06T12:00:00-06:00");

const seedLedger: SeedLedger = {
  payments: [
    { id: "PAY-100", amountCents: 24086, paidAt: new Date("2026-11-20T15:00:00-06:00") },
    { id: "PAY-101", amountCents: 10000, paidAt: new Date("2026-12-04T16:00:00-06:00") },
  ],
  invoices: [
    {
      id: "inv-100",
      number: "INV-100",
      customerId: "cust-1",
      issuedAt: new Date("2026-11-20"),
      lines: INV_100_LINES,
      discountCents: 0,
      status: "paid",
      payments: [{ amountCents: 24086, paidAt: new Date("2026-11-20") }],
    },
    {
      id: "inv-101",
      number: "INV-101",
      customerId: "cust-2",
      issuedAt: new Date("2026-12-04"),
      lines: INV_101_LINES,
      discountCents: 0,
      status: "part_paid",
      payments: [{ amountCents: 10000, paidAt: new Date("2026-12-04") }],
    },
  ],
  jobs: [
    {
      id: "HLP-100",
      technicianId: "alex",
      status: "completed",
      completedAt: new Date("2026-11-20T11:00:00-06:00"),
    },
    {
      id: "HLP-101",
      technicianId: "blair",
      status: "completed",
      completedAt: new Date("2026-12-04T15:00:00-06:00"),
    },
  ],
  inventory: [
    { sku: "P-TRAP-15", quantityOnHand: 9 },
    { sku: "FLOAT-VALVE", quantityOnHand: 4 },
  ],
  lowStockThreshold: 5,
};

describe("dashboardMetrics", () => {
  it("matches seeded fixture as of 2026-12-06", () => {
    const m = dashboardMetrics(seedLedger, now);
    expect(m.revenueCollectedDecemberCents).toBe(10000);
    expect(m.revenueCollectedNovemberCents).toBe(24086);
    expect(m.accountsReceivableCents).toBe(18686);
    expect(m.jobsCompletedDecember).toBe(1);
    expect(m.lowStockSkus).toEqual(["FLOAT-VALVE"]);
  });
});