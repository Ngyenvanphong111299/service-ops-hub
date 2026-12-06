import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { DemoSwitcher } from "@/components/DemoSwitcher";
import { LoginForm } from "@/components/LoginForm";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "customer" ? "/portal" : "/dashboard");

  return (
    <main className="max-w-lg mx-auto px-4 py-16">
      <h1 className="text-3xl font-semibold text-cyan-900">Service Ops Hub</h1>
      <p className="mt-2 text-slate-600">
        Field-service operations demo for Harborline Plumbing (fictional). Password for
        all demo accounts: <code className="bg-slate-100 px-1 rounded">demo1234</code>
      </p>
      <div className="mt-8 p-6 bg-white rounded-xl shadow-sm border border-slate-200">
        <LoginForm />
        <div className="mt-6 pt-6 border-t border-slate-100">
          <DemoSwitcher />
        </div>
      </div>
      <p className="mt-6 text-sm text-slate-500">
        <Link href="https://github.com/Ngyenvanphong111299/service-ops-hub" className="underline">
          Source on GitHub
        </Link>
      </p>
    </main>
  );
}