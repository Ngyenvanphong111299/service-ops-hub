import { test, expect } from "@playwright/test";

test("home → office login → dashboard shows AR", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/dashboard/);
  await expect(page.getByText("Outstanding AR")).toBeVisible();
  await expect(page.getByText("$186.86")).toBeVisible();
});

test("customer portal shows pay button for open invoice", async ({ page }) => {
  await page.goto("/");
  const loginRes = await page.request.post("/api/auth/login", {
    data: { email: "sam.patel@example.demo", password: "demo1234" },
  });
  expect(loginRes.ok()).toBeTruthy();
  await page.goto("/portal");
  await expect(page.getByText("INV-101")).toBeVisible();
  await expect(page.getByRole("button", { name: /Pay with mock Stripe/i })).toBeVisible();
});