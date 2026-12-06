"use client";

import { DEMO_ACCOUNTS } from "@/lib/auth/login";
import { useRouter } from "next/navigation";

export function DemoSwitcher() {
  const router = useRouter();

  async function switchTo(email: string) {
    await fetch("/api/auth/demo-switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email }),
    });
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-2">
      <span className="text-xs text-slate-500 w-full">Demo switcher (same RBAC):</span>
      {DEMO_ACCOUNTS.map((a) => (
        <button
          key={a.email}
          type="button"
          onClick={() => switchTo(a.email)}
          className="text-xs px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50"
        >
          {a.label}
        </button>
      ))}
    </div>
  );
}