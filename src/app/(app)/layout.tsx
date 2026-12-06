import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { AppNav } from "@/components/AppNav";
import { DemoSwitcher } from "@/components/DemoSwitcher";
import Link from "next/link";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <Link href="/" className="text-lg font-semibold text-cyan-900">
            Harborline Ops
          </Link>
          <p className="text-xs text-slate-500 capitalize">Signed in as {user.role}</p>
        </div>
        <AppNav user={user} />
      </header>
      <div className="mb-6">
        <DemoSwitcher />
      </div>
      {children}
    </div>
  );
}