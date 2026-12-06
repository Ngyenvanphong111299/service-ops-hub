import { test } from "@playwright/test";
import path from "path";

const out = path.join(process.cwd(), "docs", "screenshots");

test.describe.configure({ mode: "serial" });

test("capture demo screenshots", async ({ page }) => {
  await page.goto("/");
  await page.screenshot({ path: path.join(out, "01-login.png"), fullPage: true });

  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/dashboard/);
  await page.screenshot({ path: path.join(out, "02-dashboard.png"), fullPage: true });

  await page.goto("/jobs");
  await page.screenshot({ path: path.join(out, "03-jobs.png"), fullPage: true });

  await page.goto("/invoices");
  await page.screenshot({ path: path.join(out, "04-invoices.png"), fullPage: true });
});