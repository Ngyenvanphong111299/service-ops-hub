import { TAX_BASIS_POINTS } from "./types";

/** Half-up rounding to nearest cent on fractional cent amounts. */
export function halfUpCents(fractionalCents: number): number {
  if (fractionalCents >= 0) {
    return Math.floor(fractionalCents + 0.5);
  }
  return Math.ceil(fractionalCents - 0.5);
}

/**
 * Tax once on taxable amount: taxable * rate (basis points) / 10000, half-up.
 */
export function computeTaxCents(taxableCents: number): number {
  if (taxableCents <= 0) return 0;
  const raw = (taxableCents * TAX_BASIS_POINTS) / 10000;
  return halfUpCents(raw);
}

export function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}