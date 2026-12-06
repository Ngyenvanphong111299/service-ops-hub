import type { Metadata } from "next";
import "./globals.css";
import { DemoBanner } from "@/components/DemoBanner";

export const metadata: Metadata = {
  title: "Harborline Plumbing — Service Ops Hub (Demo)",
  description:
    "Fictional field-service operations demo: scheduling, invoicing, payments, inventory, RBAC.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <DemoBanner />
        {children}
      </body>
    </html>
  );
}