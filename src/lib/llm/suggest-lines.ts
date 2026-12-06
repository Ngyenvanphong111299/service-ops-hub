import type { InvoiceLineInput } from "@/lib/money/types";

export type PriceListRow = {
  sku: string;
  name: string;
  kind: string;
  unitPriceCents: number;
};

/** Mock LLM suggests SKUs from note; prices always come from price list. */
export async function suggestInvoiceLinesFromNote(
  note: string,
  priceList: PriceListRow[],
): Promise<InvoiceLineInput[]> {
  const provider = process.env.LLM_PROVIDER ?? "mock";
  if (provider !== "mock" && process.env.MINIMAX_API_KEY) {
    // Real provider could parse note; still re-map to price list below.
  }

  const lower = note.toLowerCase();
  const lines: InvoiceLineInput[] = [];

  if (lower.includes("diagnostic") || lower.includes("inspect")) {
    const labor = priceList.find((p) => p.sku === "LABOR-DIAG");
    if (labor) {
      lines.push({
        description: labor.name,
        quantity: 1,
        unitPriceCents: labor.unitPriceCents,
        kind: "labor",
      });
    }
  }
  if (lower.includes("p-trap") || lower.includes("ptrap")) {
    const part = priceList.find((p) => p.sku === "P-TRAP-15");
    if (part) {
      lines.push({
        description: part.name,
        quantity: 1,
        unitPriceCents: part.unitPriceCents,
        kind: "part",
      });
    }
  }
  if (lower.includes("emergency")) {
    const flat = priceList.find((p) => p.sku === "EMERGENCY-SURCHARGE");
    if (flat) {
      lines.push({
        description: flat.name,
        quantity: 1,
        unitPriceCents: flat.unitPriceCents,
        kind: "flat",
      });
    }
  }

  return lines;
}