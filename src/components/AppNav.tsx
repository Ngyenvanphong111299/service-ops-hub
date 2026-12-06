import Link from "next/link";
import type { AuthUser } from "@/lib/auth/rbac";
import { can } from "@/lib/auth/rbac";

export function AppNav({ user }: { user: AuthUser }) {
  const links: { href: string; label: string; show: boolean }[] = [
    { href: "/dashboard", label: "Dashboard", show: can(user, "dashboard:finance") },
    { href: "/jobs", label: "Jobs", show: user.role !== "customer" },
    { href: "/invoices", label: "Invoices", show: true },
    { href: "/portal", label: "My portal", show: user.role === "customer" },
    { href: "/customers", label: "Customers", show: can(user, "customer:list") },
    { href: "/inventory", label: "Inventory", show: can(user, "dashboard:finance") },
    { href: "/audit", label: "Audit log", show: can(user, "audit:read") },
  ];

  return (
    <nav className="flex flex-wrap gap-3 text-sm font-medium text-slate-700">
      {links
        .filter((l) => l.show)
        .map((l) => (
          <Link key={l.href} href={l.href} className="hover:text-cyan-800">
            {l.label}
          </Link>
        ))}
    </nav>
  );
}