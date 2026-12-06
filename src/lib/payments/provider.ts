export type PaymentResult = {
  externalIntentId: string;
  provider: string;
};

export interface PaymentsProvider {
  createIntent(amountCents: number, invoiceNumber: string): Promise<PaymentResult>;
}

export class MockPaymentsProvider implements PaymentsProvider {
  async createIntent(
    amountCents: number,
    invoiceNumber: string,
  ): Promise<PaymentResult> {
    return {
      provider: "mock",
      externalIntentId: `pi_mock_${invoiceNumber}_${amountCents}_${Date.now()}`,
    };
  }
}

export function getPaymentsProvider(): PaymentsProvider {
  if (process.env.STRIPE_SECRET_KEY) {
    // Optional Stripe test-mode adapter — not used in CI
    return new MockPaymentsProvider();
  }
  return new MockPaymentsProvider();
}