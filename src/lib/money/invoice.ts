import { computeTaxCents } from "./tax";
import type {
  InvoiceComputeInput,
  InvoiceLedger,
  InvoiceStatus,
  InvoiceTotals,
  PaymentInput,
} from "./types";

export function computeInvoice(input: InvoiceComputeInput): InvoiceTotals {
  const subtotalCents = input.lines.reduce(
    (sum, line) => sum + Math.round(line.quantity * line.unitPriceCents),
    0,
  );
  const discountCents = Math.max(0, Math.min(input.discountCents, subtotalCents));
  const taxableCents = subtotalCents - discountCents;
  const taxCents = computeTaxCents(taxableCents);
  const totalCents = taxableCents + taxCents;

  return {
    subtotalCents,
    discountCents,
    taxableCents,
    taxCents,
    totalCents,
  };
}

export function sumPaymentsCents(payments: PaymentInput[]): number {
  return payments.reduce((s, p) => s + p.amountCents, 0);
}

export function balanceDueCents(ledger: InvoiceLedger): number {
  const { totalCents } = computeInvoice(ledger);
  const paid = sumPaymentsCents(ledger.payments);
  return Math.max(0, totalCents - paid);
}

export function deriveInvoiceStatus(
  current: InvoiceStatus,
  balance: number,
  totalCents: number,
): InvoiceStatus {
  if (current === "void" || current === "draft") return current;
  if (balance <= 0 && totalCents > 0) return "paid";
  if (balance > 0 && balance < totalCents) return "part_paid";
  if (balance === totalCents) return "issued";
  return current;
}

export class InvoiceError extends Error {
  constructor(
    message: string,
    public code: string,
  ) {
    super(message);
    this.name = "InvoiceError";
  }
}

export function applyPayment(
  ledger: InvoiceLedger,
  payment: PaymentInput,
): InvoiceLedger {
  if (ledger.status === "void") {
    throw new InvoiceError("Cannot pay a void invoice", "INVOICE_VOID");
  }
  if (ledger.status === "draft") {
    throw new InvoiceError("Cannot pay a draft invoice", "INVOICE_DRAFT");
  }
  const { totalCents } = computeInvoice(ledger);
  const balance = balanceDueCents(ledger);
  if (payment.amountCents > balance) {
    throw new InvoiceError(
      "Payment exceeds outstanding balance",
      "OVERPAYMENT",
    );
  }
  if (payment.amountCents <= 0) {
    throw new InvoiceError("Payment must be positive", "INVALID_PAYMENT");
  }

  const payments = [...ledger.payments, payment];
  const newBalance = totalCents - sumPaymentsCents(payments);
  const status = deriveInvoiceStatus(ledger.status, newBalance, totalCents);

  return {
    ...ledger,
    payments,
    status: status === "draft" ? "issued" : status,
  };
}

export function voidInvoice(ledger: InvoiceLedger): InvoiceLedger {
  if (ledger.status === "paid" || sumPaymentsCents(ledger.payments) > 0) {
    throw new InvoiceError(
      "Cannot void an invoice with payments",
      "VOID_WITH_PAYMENTS",
    );
  }
  return { ...ledger, status: "void" };
}