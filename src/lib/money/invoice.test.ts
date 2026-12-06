import { describe, expect, it } from "vitest";
import {
  applyPayment,
  computeInvoice,
  voidInvoice,
  balanceDueCents,
} from "./invoice";
import { computeTaxCents, halfUpCents } from "./tax";
import type { InvoiceLedger, InvoiceLineInput } from "./types";

const INV_100_LINES: InvoiceLineInput[] = [
  { description: "Diagnostic labor", quantity: 2, unitPriceCents: 9000, kind: "labor" },
  { description: "P-TRAP-15", quantity: 1, unitPriceCents: 1850, kind: "part" },
  { description: "FLOAT-VALVE", quantity: 1, unitPriceCents: 2400, kind: "part" },
];

const INV_101_LINES: InvoiceLineInput[] = [
  { description: "Repair labor", quantity: 2, unitPriceCents: 11000, kind: "labor" },
  { description: "Emergency surcharge", quantity: 1, unitPriceCents: 4500, kind: "flat" },
];

describe("computeInvoice", () => {
  it("INV-100 fixture totals", () => {
    const t = computeInvoice({ lines: INV_100_LINES, discountCents: 0 });
    expect(t.subtotalCents).toBe(22250);
    expect(t.taxCents).toBe(1836);
    expect(t.totalCents).toBe(24086);
  });

  it("INV-101 fixture totals", () => {
    const t = computeInvoice({ lines: INV_101_LINES, discountCents: 0 });
    expect(t.subtotalCents).toBe(26500);
    expect(t.taxCents).toBe(2186);
    expect(t.totalCents).toBe(28686);
  });

  it("caps discount when greater than subtotal", () => {
    const t = computeInvoice({ lines: INV_100_LINES, discountCents: 999999 });
    expect(t.discountCents).toBe(22250);
    expect(t.taxableCents).toBe(0);
    expect(t.taxCents).toBe(0);
    expect(t.totalCents).toBe(0);
  });

  it("10% discount on INV-100 before tax", () => {
    const discountCents = 2225;
    const t = computeInvoice({ lines: INV_100_LINES, discountCents });
    expect(t.taxableCents).toBe(20025);
    expect(t.taxCents).toBe(1652);
    expect(t.totalCents).toBe(21677);
  });

  it("rounding corner: exact integer tax", () => {
    const taxable = 10000;
    expect(computeTaxCents(taxable)).toBe(825);
  });

  it("rounding corner: half-up at .5 fractional cent", () => {
    expect(halfUpCents(1835.5)).toBe(1836);
    expect(halfUpCents(2186.5)).toBe(2187);
    const taxable = 12121;
    const raw = (taxable * 825) / 10000;
    expect(raw).toBe(999.9825);
    expect(halfUpCents(raw)).toBe(1000);
    expect(computeTaxCents(taxable)).toBe(1000);
  });
});

describe("applyPayment", () => {
  const paidInv100: InvoiceLedger = {
    lines: INV_100_LINES,
    discountCents: 0,
    status: "issued",
    payments: [],
  };

  it("full payment marks paid", () => {
    const next = applyPayment(paidInv100, {
      amountCents: 24086,
      paidAt: new Date("2026-11-20"),
    });
    expect(next.status).toBe("paid");
    expect(balanceDueCents(next)).toBe(0);
  });

  it("partial payment on INV-101", () => {
    const inv101: InvoiceLedger = {
      lines: INV_101_LINES,
      discountCents: 0,
      status: "issued",
      payments: [],
    };
    const next = applyPayment(inv101, {
      amountCents: 10000,
      paidAt: new Date("2026-12-04"),
    });
    expect(next.status).toBe("part_paid");
    expect(balanceDueCents(next)).toBe(18686);
  });

  it("rejects overpayment by one cent", () => {
    const inv101: InvoiceLedger = {
      lines: INV_101_LINES,
      discountCents: 0,
      status: "part_paid",
      payments: [{ amountCents: 10000, paidAt: new Date() }],
    };
    expect(() =>
      applyPayment(inv101, { amountCents: 18687, paidAt: new Date() }),
    ).toThrow(/exceeds/);
  });

  it("rejects voiding paid invoice path via voidInvoice", () => {
    const paid: InvoiceLedger = {
      lines: INV_100_LINES,
      discountCents: 0,
      status: "paid",
      payments: [{ amountCents: 24086, paidAt: new Date() }],
    };
    expect(() => voidInvoice(paid)).toThrow();
  });
});