import { getCurrentUser } from "@/lib/session";
import { canReadInvoice } from "@/lib/auth/rbac";
import { jsonError } from "@/lib/api/errors";
import { prisma } from "@/lib/db";
import { renderInvoicePdf } from "@/lib/pdf/render-invoice-pdf";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);

  const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { lines: true, customer: true, organization: true },
  });
  if (!invoice || invoice.organizationId !== dbUser.organizationId) {
    return jsonError("Not found", 404);
  }
  if (!canReadInvoice(user, invoice.customerId)) {
    return jsonError("Forbidden", 403);
  }

  const pdf = await renderInvoicePdf(invoice);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${invoice.number}.pdf"`,
    },
  });
}