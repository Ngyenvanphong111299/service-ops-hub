import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { can } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getDashboardForOrg } from "@/lib/services/dashboard-service";
import { formatUsd } from "@/lib/money/tax";
import { DashboardCharts } from "@/components/DashboardCharts";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user || !can(user, "dashboard:finance")) redirect("/jobs");

  const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  const m = await getDashboardForOrg(dbUser.organizationId);

  const tiles = [
    { label: "Collected (Dec 2026)", value: formatUsd(m.revenueCollectedDecemberCents) },
    { label: "Collected (Nov 2026)", value: formatUsd(m.revenueCollectedNovemberCents) },
    { label: "Outstanding AR", value: formatUsd(m.accountsReceivableCents) },
    { label: "Jobs completed (Dec)", value: String(m.jobsCompletedDecember) },
    {
      label: "Low stock",
      value: m.lowStockSkus.length ? m.lowStockSkus.join(", ") : "None",
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Owner / office dashboard</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tiles.map((t) => (
          <article
            key={t.label}
            className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm"
          >
            <p className="text-sm text-slate-500">{t.label}</p>
            <p className="text-xl font-semibold mt-1">{t.value}</p>
          </article>
        ))}
      </div>
      <DashboardCharts
        utilization={m.technicianUtilization}
        decemberCents={m.revenueCollectedDecemberCents}
        arCents={m.accountsReceivableCents}
      />
    </div>
  );
}