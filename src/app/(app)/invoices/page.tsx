import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { canReadInvoice } from "@/lib/auth/rbac";
import { balanceDueCents } from "@/lib/money/invoice";
import { linesFromDb } from "@/lib/services/invoice-service";
import { formatUsd } from "@/lib/money/tax";
import Link from "next/link";

export default async function InvoicesPage() {
  const user = await getCurrentUser();
  const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user!.id } });
  const invoices = await prisma.invoice.findMany({
    where: { organizationId: dbUser.organizationId },
    include: { lines: true, payments: true, customer: true },
    orderBy: { number: "asc" },
  });

  const visible = invoices.filter((inv) => canReadInvoice(user!, inv.customerId));

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Invoices</h1>
      <ul className="space-y-3">
        {visible.map((inv) => {
          const bal = balanceDueCents({
            lines: linesFromDb(inv.lines),
            discountCents: inv.discountCents,
            status: inv.status as "issued",
            payments: inv.payments.map((p) => ({
              amountCents: p.amountCents,
              paidAt: p.paidAt,
            })),
          });
          return (
            <li
              key={inv.id}
              className="bg-white border rounded-lg p-4 flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <p className="font-mono font-medium">{inv.number}</p>
                <p className="text-sm text-slate-600">{inv.customer.name}</p>
                <p className="text-sm">
                  Total {formatUsd(inv.totalCents)} · Balance {formatUsd(bal)} ·{" "}
                  <span className="capitalize">{inv.status.replace("_", " ")}</span>
                </p>
              </div>
              <Link
                href={`/api/invoices/${inv.id}/pdf`}
                className="text-sm text-cyan-800 underline"
                target="_blank"
              >
                PDF
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}