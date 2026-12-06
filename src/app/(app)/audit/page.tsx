import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { can } from "@/lib/auth/rbac";
import { redirect } from "next/navigation";

export default async function AuditPage() {
  const user = await getCurrentUser();
  if (!user || !can(user, "audit:read")) redirect("/jobs");

  const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  const rows = await prisma.auditLog.findMany({
    where: { organizationId: dbUser.organizationId },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { actor: true },
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Audit log</h1>
      <ul className="space-y-2 text-sm">
        {rows.map((r) => (
          <li key={r.id} className="bg-white border rounded p-3">
            <span className="font-mono text-xs text-slate-500">
              {r.createdAt.toISOString()}
            </span>
            <p>
              <strong>{r.action}</strong> on {r.entityType}
              {r.actor ? ` — ${r.actor.name}` : ""}
            </p>
          </li>
        ))}
        {rows.length === 0 && (
          <li className="text-slate-500">No audit entries yet (payments and overrides appear here).</li>
        )}
      </ul>
    </div>
  );
}