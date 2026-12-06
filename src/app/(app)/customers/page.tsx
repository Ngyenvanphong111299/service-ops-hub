import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { can } from "@/lib/auth/rbac";
import { redirect } from "next/navigation";

export default async function CustomersPage() {
  const user = await getCurrentUser();
  if (!user || !can(user, "customer:list")) redirect("/portal");

  const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  const customers = await prisma.customer.findMany({
    where: { organizationId: dbUser.organizationId },
    include: { addresses: true, jobs: true },
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Customers</h1>
      <ul className="space-y-3">
        {customers.map((c) => (
          <li key={c.id} className="bg-white border rounded-lg p-4">
            <p className="font-medium">{c.name}</p>
            <p className="text-sm text-slate-600">{c.email}</p>
            <p className="text-sm mt-1">{c.jobs.length} jobs</p>
          </li>
        ))}
      </ul>
    </div>
  );
}