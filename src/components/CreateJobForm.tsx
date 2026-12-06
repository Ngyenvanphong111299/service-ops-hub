"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CreateJobForm({
  customers,
  technicians,
}: {
  customers: { id: string; name: string }[];
  technicians: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: fd.get("customerId"),
        technicianId: fd.get("technicianId"),
        scheduledStart: fd.get("scheduledStart"),
        scheduledEnd: fd.get("scheduledEnd"),
      }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to create job");
      return;
    }
    router.refresh();
  }

  return (
    <section className="bg-white border rounded-lg p-4">
      <h2 className="font-medium mb-3">Create job (office)</h2>
      <form onSubmit={submit} className="grid sm:grid-cols-2 gap-3 text-sm">
        <select name="customerId" className="border rounded px-2 py-2" required>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="technicianId" className="border rounded px-2 py-2" required>
          {technicians.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <input
          name="scheduledStart"
          type="datetime-local"
          className="border rounded px-2 py-2"
          defaultValue="2026-12-08T09:00"
          required
        />
        <input
          name="scheduledEnd"
          type="datetime-local"
          className="border rounded px-2 py-2"
          defaultValue="2026-12-08T10:00"
          required
        />
        <button
          type="submit"
          className="sm:col-span-2 bg-cyan-800 text-white rounded py-2 hover:bg-cyan-900"
        >
          Schedule job
        </button>
      </form>
      {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
    </section>
  );
}