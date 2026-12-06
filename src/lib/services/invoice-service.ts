import { prisma } from "@/lib/db";
import { computeInvoice, balanceDueCents, applyPayment } from "@/lib/money/invoice";
import type { InvoiceLineInput } from "@/lib/money/types";
import { getPaymentsProvider } from "@/lib/payments/provider";
import { writeAudit } from "./audit";
import type { AuthUser } from "@/lib/auth/rbac";
import { assertCan } from "@/lib/auth/rbac";

export function linesFromDb(
  lines: { description: string; quantity: number; unitPriceCents: number; kind: string }[],
): InvoiceLineInput[] {
  return lines.map((l) => ({
    description: l.description,
    quantity: l.quantity,
    unitPriceCents: l.unitPriceCents,
    kind: l.kind as InvoiceLineInput["kind"],
  }));
}

export async function recordPaymentForInvoice(
  invoiceId: string,
  amountCents: number,
  actor: AuthUser,
) {
  const invoiceForAuth = await prisma.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
    select: { customerId: true },
  });
  const selfPay =
    actor.role === "customer" && actor.customerId === invoiceForAuth.customerId;
  if (!selfPay) {
    assertCan(actor, "payment:record");
  }

  const invoice = await prisma.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
    include: { payments: true, lines: true },
  });

  const ledger = {
    lines: linesFromDb(invoice.lines),
    discountCents: invoice.discountCents,
    status: invoice.status as "issued" | "part_paid" | "paid" | "void" | "draft",
    payments: invoice.payments.map((p) => ({
      amountCents: p.amountCents,
      paidAt: p.paidAt,
    })),
  };

  const provider = getPaymentsProvider();
  const intent = await provider.createIntent(amountCents, invoice.number);

  const updated = applyPayment(ledger, {
    amountCents,
    paidAt: new Date(),
  });

  const code = `PAY-${Date.now().toString(36)}`;
  await prisma.$transaction([
    prisma.payment.create({
      data: {
        code,
        amountCents,
        paidAt: new Date(),
        provider: intent.provider,
        externalIntentId: intent.externalIntentId,
        invoiceId: invoice.id,
        demoFake: true,
      },
    }),
    prisma.invoice.update({
      where: { id: invoice.id },
      data: { status: updated.status },
    }),
  ]);

  await writeAudit(invoice.organizationId, actor, "payment.recorded", "invoice", invoice.id, {
    amountCents,
    code,
  });

  return { balanceDue: balanceDueCents(updated), status: updated.status };
}

export async function issueInvoiceFromLines(
  orgId: string,
  customerId: string,
  jobId: string | null,
  lines: InvoiceLineInput[],
  discountCents: number,
  actor: AuthUser,
) {
  assertCan(actor, "invoice:issue");
  const totals = computeInvoice({ lines, discountCents });
  const count = await prisma.invoice.count({ where: { organizationId: orgId } });
  const number = `INV-${200 + count}`;

  const inv = await prisma.invoice.create({
    data: {
      number,
      status: "issued",
      discountCents,
      subtotalCents: totals.subtotalCents,
      taxCents: totals.taxCents,
      totalCents: totals.totalCents,
      issuedAt: new Date(),
      organizationId: orgId,
      customerId,
      jobId,
      demoFake: true,
      lines: {
        create: lines.map((l) => ({
          description: l.description,
          quantity: l.quantity,
          unitPriceCents: l.unitPriceCents,
          kind: l.kind,
        })),
      },
    },
  });

  await writeAudit(orgId, actor, "invoice.issued", "invoice", inv.id, { number });
  return inv;
}