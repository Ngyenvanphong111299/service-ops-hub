import type { InvoiceLineInput } from "@/lib/money/types";

export const INV_100_LINES: InvoiceLineInput[] = [
  { description: "Diagnostic labor (2.0 hr)", quantity: 2, unitPriceCents: 9000, kind: "labor" },
  { description: "P-TRAP-15", quantity: 1, unitPriceCents: 1850, kind: "part" },
  { description: "FLOAT-VALVE", quantity: 1, unitPriceCents: 2400, kind: "part" },
];

export const INV_101_LINES: InvoiceLineInput[] = [
  { description: "Repair labor (2.0 hr)", quantity: 2, unitPriceCents: 11000, kind: "labor" },
  { description: "Emergency surcharge", quantity: 1, unitPriceCents: 4500, kind: "flat" },
];