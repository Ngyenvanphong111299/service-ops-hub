"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function DashboardCharts({
  utilization,
  decemberCents,
  arCents,
}: {
  utilization: Record<string, number>;
  decemberCents: number;
  arCents: number;
}) {
  const utilData = Object.entries(utilization).map(([id, completed]) => ({
    name: id.slice(0, 6),
    completed,
  }));

  const cashData = [
    { name: "Dec collected", cents: decemberCents },
    { name: "AR", cents: arCents },
  ];

  return (
    <div className="grid lg:grid-cols-2 gap-6 mt-8">
      <section className="bg-white border rounded-lg p-4 h-72">
        <h2 className="text-sm font-medium text-slate-600 mb-2">Jobs per technician</h2>
        <ResponsiveContainer width="100%" height="90%">
          <BarChart data={utilData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="completed" fill="#0e7490" />
          </BarChart>
        </ResponsiveContainer>
      </section>
      <section className="bg-white border rounded-lg p-4 h-72">
        <h2 className="text-sm font-medium text-slate-600 mb-2">Cash snapshot (cents)</h2>
        <ResponsiveContainer width="100%" height="90%">
          <BarChart data={cashData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip formatter={(v: number) => `$${(v / 100).toFixed(2)}`} />
            <Bar dataKey="cents" fill="#0369a1" />
          </BarChart>
        </ResponsiveContainer>
      </section>
    </div>
  );
}