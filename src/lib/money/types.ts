export const TAX_BASIS_POINTS = 825; // 8.25%

export type InvoiceLineInput = {
  description: string;
  quantity: number;
  unitPriceCents: number;
  kind: "labor" | "part" | "flat";
};

export type InvoiceComputeInput = {
  lines: InvoiceLineInput[];
  discountCents: number;
};

export type InvoiceTotals = {
  subtotalCents: number;
  discountCents: number;
  taxableCents: number;
  taxCents: number;
  totalCents: number;
};

export type InvoiceStatus =
  | "draft"
  | "issued"
  | "part_paid"
  | "paid"
  | "void";

export type PaymentInput = {
  amountCents: number;
  paidAt: Date;
};

export type InvoiceLedger = InvoiceComputeInput & {
  status: InvoiceStatus;
  payments: PaymentInput[];
};