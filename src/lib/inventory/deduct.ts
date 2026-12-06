export type PartStock = {
  sku: string;
  quantityOnHand: number;
};

export type PartUsage = {
  sku: string;
  quantity: number;
};

export class InventoryError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: { sku: string; needed: number; available: number },
  ) {
    super(message);
    this.name = "InventoryError";
  }
}

export function applyDeductions(
  stock: PartStock[],
  usages: PartUsage[],
  options?: { allowNegative?: boolean; overrideReason?: string },
): PartStock[] {
  const map = new Map(stock.map((s) => [s.sku, s.quantityOnHand]));
  for (const u of usages) {
    const available = map.get(u.sku) ?? 0;
    const after = available - u.quantity;
    if (after < 0 && !options?.allowNegative) {
      throw new InventoryError(
        `Insufficient stock for ${u.sku}`,
        "INSUFFICIENT_STOCK",
        { sku: u.sku, needed: u.quantity, available },
      );
    }
    if (after < 0 && options?.allowNegative && !options.overrideReason?.trim()) {
      throw new InventoryError(
        "Override reason required for negative inventory",
        "OVERRIDE_REASON_REQUIRED",
        { sku: u.sku, needed: u.quantity, available },
      );
    }
    map.set(u.sku, after);
  }
  return [...map.entries()].map(([sku, quantityOnHand]) => ({
    sku,
    quantityOnHand,
  }));
}