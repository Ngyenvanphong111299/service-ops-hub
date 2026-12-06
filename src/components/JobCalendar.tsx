"use client";

type JobRow = {
  id: string;
  code: string;
  status: string;
  start: string;
  end: string;
  technician: string;
  customer: string;
};

export function JobCalendar({ jobs }: { jobs: JobRow[] }) {
  return (
    <div className="bg-white border rounded-lg overflow-hidden mb-8">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left">
          <tr>
            <th className="p-3">Code</th>
            <th className="p-3">When</th>
            <th className="p-3">Tech</th>
            <th className="p-3">Customer</th>
            <th className="p-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((j) => (
            <tr key={j.id} className="border-t border-slate-100">
              <td className="p-3 font-mono">{j.code}</td>
              <td className="p-3">
                {new Date(j.start).toLocaleString("en-US", {
                  timeZone: "America/Chicago",
                })}{" "}
                –{" "}
                {new Date(j.end).toLocaleTimeString("en-US", {
                  timeZone: "America/Chicago",
                })}
              </td>
              <td className="p-3">{j.technician}</td>
              <td className="p-3">{j.customer}</td>
              <td className="p-3 capitalize">{j.status.replace("_", " ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}