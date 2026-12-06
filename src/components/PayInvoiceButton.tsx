"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function PayInvoiceButton({
  invoiceId,
  amountCents,
}: {
  invoiceId: string;
  amountCents: number;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function pay() {
    setLoading(true);
    await fetch(`/api/invoices/${invoiceId}/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amountCents }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={pay}
      disabled={loading}
      className="mt-2 text-sm px-3 py-1 bg-emerald-700 text-white rounded hover:bg-emerald-800 disabled:opacity-50"
    >
      {loading ? "Processing…" : "Pay with mock Stripe"}
    </button>
  );
}