import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { canReadInvoice } from "@/lib/auth/rbac";
import { jsonError } from "@/lib/api/errors";
import { prisma } from "@/lib/db";
import { recordPaymentForInvoice, linesFromDb } from "@/lib/services/invoice-service";
import { balanceDueCents } from "@/lib/money/invoice";
import { InvoiceError } from "@/lib/money/invoice";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);

  const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { lines: true, payments: true },
  });
  if (!invoice || invoice.organizationId !== dbUser.organizationId) {
    return jsonError("Not found", 404);
  }

  if (!canReadInvoice(user, invoice.customerId)) {
    return jsonError("Forbidden", 403);
  }

  const body = (await req.json().catch(() => ({}))) as { amountCents?: number };
  const ledger = {
    lines: linesFromDb(invoice.lines),
    discountCents: invoice.discountCents,
    status: invoice.status as "issued" | "part_paid" | "paid" | "void" | "draft",
    payments: invoice.payments.map((p) => ({
      amountCents: p.amountCents,
      paidAt: p.paidAt,
    })),
  };
  const amountCents = body.amountCents ?? balanceDueCents(ledger);

  try {
    const result = await recordPaymentForInvoice(id, amountCents, user);
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof InvoiceError) {
      return jsonError(e.message, 400, e.code);
    }
    const err = e as Error & { code?: string };
    if (err.code === "FORBIDDEN") return jsonError("Forbidden", 403);
    throw e;
  }
}