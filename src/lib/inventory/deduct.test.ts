import { describe, expect, it } from "vitest";
import { applyDeductions, InventoryError } from "./deduct";

describe("inventory deductions", () => {
  const stock = [
    { sku: "P-TRAP-15", quantityOnHand: 10 },
    { sku: "FLOAT-VALVE", quantityOnHand: 5 },
  ];

  it("deducts one P-TRAP-15", () => {
    const next = applyDeductions(stock, [{ sku: "P-TRAP-15", quantity: 1 }]);
    const part = next.find((p) => p.sku === "P-TRAP-15");
    expect(part?.quantityOnHand).toBe(9);
  });

  it("fails when 100 units needed", () => {
    expect(() =>
      applyDeductions(stock, [{ sku: "P-TRAP-15", quantity: 100 }]),
    ).toThrow(InventoryError);
  });

  it("override requires reason", () => {
    expect(() =>
      applyDeductions(stock, [{ sku: "P-TRAP-15", quantity: 100 }], {
        allowNegative: true,
      }),
    ).toThrow(/Override reason/);
  });

  it("override with reason allows negative", () => {
    const next = applyDeductions(stock, [{ sku: "P-TRAP-15", quantity: 100 }], {
      allowNegative: true,
      overrideReason: "Emergency job — backordered",
    });
    expect(next.find((p) => p.sku === "P-TRAP-15")?.quantityOnHand).toBe(-90);
  });
});