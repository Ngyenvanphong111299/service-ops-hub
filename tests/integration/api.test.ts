import { describe, it, expect, beforeAll } from "vitest";
import { execSync } from "child_process";
import { PrismaClient } from "@prisma/client";

const BASE = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3456";

beforeAll(async () => {
  process.env.SESSION_SECRET =
    process.env.SESSION_SECRET ?? "test-session-secret-32-characters!!";
  process.env.DEMO_NOW = "2026-12-06T12:00:00-06:00";
  if (!process.env.TEST_BASE_URL) {
    process.env.DATABASE_URL = "file:./test-integration.db";
    execSync("rm -f prisma/test-integration.db prisma/test-integration.db-journal", {
      stdio: "inherit",
    });
    execSync("npx prisma db push", {
      env: process.env,
      stdio: "inherit",
    });
    execSync("npm run db:seed", { env: process.env, stdio: "inherit" });
  }
}, 120_000);

async function login(email: string): Promise<string> {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "demo1234" }),
  });
  expect(res.status).toBe(200);
  const setCookie = res.headers.get("set-cookie");
  expect(setCookie).toBeTruthy();
  return setCookie!.split(";")[0]!;
}

describe("integration API", () => {
  it("dashboard AR matches fixture after seed", async () => {
    const cookie = await login("office@harborline.demo");
    const res = await fetch(`${BASE}/api/dashboard`, {
      headers: { Cookie: cookie },
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.accountsReceivableCents).toBe(18686);
    expect(data.revenueCollectedDecemberCents).toBe(10000);
  });

  it("customer cannot pay another customer's invoice", async () => {
    const officeCookie = await login("office@harborline.demo");
    const listRes = await fetch(`${BASE}/api/invoices`, {
      headers: { Cookie: officeCookie },
    });
    const { invoices } = (await listRes.json()) as {
      invoices: { id: string; number: string; customerId: string }[];
    };
    const inv101 = invoices.find((i) => i.number === "INV-101");
    expect(inv101).toBeTruthy();

    const cookie = await login("jordan.lee@example.demo");
    const res = await fetch(`${BASE}/api/invoices/${inv101!.id}/pay`, {
      method: "POST",
      headers: { Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ amountCents: 100 }),
    });
    expect([403, 404]).toContain(res.status);
  });

  it("overlap booking returns 409", async () => {
    const cookie = await login("office@harborline.demo");
    const prisma = new PrismaClient();
    const alex = await prisma.technician.findFirstOrThrow({ where: { slug: "alex" } });
    const customer = await prisma.customer.findFirstOrThrow();
    await prisma.$disconnect();

    const res = await fetch(`${BASE}/api/jobs`, {
      method: "POST",
      headers: { Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: customer.id,
        technicianId: alex.id,
        scheduledStart: "2026-12-07T11:00:00-06:00",
        scheduledEnd: "2026-12-07T12:00:00-06:00",
      }),
    });
    expect(res.status).toBe(409);
  });
});