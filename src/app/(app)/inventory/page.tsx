import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { can } from "@/lib/auth/rbac";
import { redirect } from "next/navigation";

export default async function InventoryPage() {
  const user = await getCurrentUser();
  if (!user || !can(user, "dashboard:finance")) redirect("/jobs");

  const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  const org = await prisma.organization.findUniqueOrThrow({
    where: { id: dbUser.organizationId },
  });
  const parts = await prisma.part.findMany({
    where: { organizationId: dbUser.organizationId },
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Inventory</h1>
      <p className="text-sm text-slate-600 mb-4">
        Low-stock threshold: {org.lowStockThreshold} units
      </p>
      <table className="w-full text-sm bg-white border rounded-lg overflow-hidden">
        <thead className="bg-slate-50 text-left">
          <tr>
            <th className="p-3">SKU</th>
            <th className="p-3">On hand</th>
          </tr>
        </thead>
        <tbody>
          {parts.map((p) => (
            <tr key={p.id} className="border-t">
              <td className="p-3 font-mono">{p.sku}</td>
              <td
                className={`p-3 ${
                  p.quantityOnHand < org.lowStockThreshold ? "text-amber-700 font-medium" : ""
                }`}
              >
                {p.quantityOnHand}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}