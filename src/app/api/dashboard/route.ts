import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { can } from "@/lib/auth/rbac";
import { jsonError } from "@/lib/api/errors";
import { prisma } from "@/lib/db";
import { getDashboardForOrg } from "@/lib/services/dashboard-service";
import { formatUsd } from "@/lib/money/tax";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  if (!can(user, "dashboard:finance")) {
    return jsonError("Forbidden", 403, "FORBIDDEN");
  }

  const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  const metrics = await getDashboardForOrg(dbUser.organizationId);

  return NextResponse.json({
    ...metrics,
    formatted: {
      decemberCollected: formatUsd(metrics.revenueCollectedDecemberCents),
      novemberCollected: formatUsd(metrics.revenueCollectedNovemberCents),
      ar: formatUsd(metrics.accountsReceivableCents),
    },
  });
}