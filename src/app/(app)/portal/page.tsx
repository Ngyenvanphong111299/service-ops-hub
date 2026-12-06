import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { balanceDueCents } from "@/lib/money/invoice";
import { linesFromDb } from "@/lib/services/invoice-service";
import { formatUsd } from "@/lib/money/tax";
import { PayInvoiceButton } from "@/components/PayInvoiceButton";

export default async function PortalPage() {
  const user = await getCurrentUser();
  if (!user?.customerId) redirect("/dashboard");

  const [jobs, invoices] = await Promise.all([
    prisma.job.findMany({
      where: { customerId: user.customerId },
      orderBy: { scheduledStart: "asc" },
    }),
    prisma.invoice.findMany({
      where: { customerId: user.customerId, status: { not: "void" } },
      include: { lines: true, payments: true },
    }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Customer portal</h1>
      <section className="mb-8">
        <h2 className="font-medium mb-2">Upcoming jobs</h2>
        <ul className="space-y-2 text-sm">
          {jobs
            .filter((j) => j.status === "scheduled" || j.status === "in_progress")
            .map((j) => (
              <li key={j.id} className="bg-white border rounded p-3">
                {j.code} —{" "}
                {j.scheduledStart.toLocaleString("en-US", {
                  timeZone: "America/Chicago",
                })}
              </li>
            ))}
        </ul>
      </section>
      <section>
        <h2 className="font-medium mb-2">Invoices</h2>
        <ul className="space-y-3">
          {invoices.map((inv) => {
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
              <li key={inv.id} className="bg-white border rounded-lg p-4">
                <p className="font-mono">{inv.number}</p>
                <p className="text-sm">
                  Total {formatUsd(inv.totalCents)} · Due {formatUsd(bal)}
                </p>
                {bal > 0 && <PayInvoiceButton invoiceId={inv.id} amountCents={bal} />}
                <a
                  className="text-sm text-cyan-800 underline ml-3"
                  href={`/api/invoices/${inv.id}/pdf`}
                  target="_blank"
                >
                  Download PDF
                </a>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}