import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";
import { formatUsd } from "@/lib/money/tax";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 11, fontFamily: "Helvetica" },
  h1: { fontSize: 18, marginBottom: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", marginVertical: 2 },
  bold: { fontWeight: "bold" },
  disclaimer: { marginTop: 24, fontSize: 9, color: "#666" },
});

type InvoiceRow = {
  number: string;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  discountCents: number;
  customer: { name: string; email: string };
  organization: { name: string };
  lines: {
    description: string;
    quantity: number;
    unitPriceCents: number;
  }[];
};

function InvoiceDoc({ invoice }: { invoice: InvoiceRow }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>{invoice.organization.name}</Text>
        <Text>Invoice {invoice.number}</Text>
        <Text>Bill to: {invoice.customer.name}</Text>
        <View style={{ marginVertical: 16 }}>
          {invoice.lines.map((line, i) => (
            <View key={i} style={styles.row}>
              <Text>
                {line.description} × {line.quantity}
              </Text>
              <Text>{formatUsd(Math.round(line.quantity * line.unitPriceCents))}</Text>
            </View>
          ))}
        </View>
        <View style={styles.row}>
          <Text>Subtotal</Text>
          <Text>{formatUsd(invoice.subtotalCents)}</Text>
        </View>
        {invoice.discountCents > 0 && (
          <View style={styles.row}>
            <Text>Discount</Text>
            <Text>-{formatUsd(invoice.discountCents)}</Text>
          </View>
        )}
        <View style={styles.row}>
          <Text>Tax (8.25%)</Text>
          <Text>{formatUsd(invoice.taxCents)}</Text>
        </View>
        <View style={[styles.row, styles.bold]}>
          <Text>Total</Text>
          <Text>{formatUsd(invoice.totalCents)}</Text>
        </View>
        <Text style={styles.disclaimer}>
          Fictional demo invoice — Harborline Plumbing is not a real company. All
          customers and amounts are invented for portfolio demonstration.
        </Text>
      </Page>
    </Document>
  );
}

export async function renderInvoicePdf(invoice: InvoiceRow): Promise<Buffer> {
  const buf = await renderToBuffer(<InvoiceDoc invoice={invoice} />);
  return Buffer.from(buf);
}