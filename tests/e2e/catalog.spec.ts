import { expect, test } from "@playwright/test";
import { db } from "../../lib/db";

// Runs with the dev server on the TEST database (see playwright.config.ts).
test.beforeEach(async () => {
  await db.test.deleteMany({ where: { name: { startsWith: "ZZTEST" } } });
  await db.test.create({ data: { name: "ZZTEST Very Long Test Name For Small Phone Screens Full Lipid Studies", priceNaira: 12500 } });
});
test.afterAll(async () => {
  await db.test.deleteMany({ where: { name: { startsWith: "ZZTEST" } } });
  await db.$disconnect();
});

test("1. a logged-out visitor sees test names and fixed prices", async ({ page }) => {
  await page.goto("/catalog");
  await expect(page).toHaveURL(/\/catalog$/);
  await expect(page.getByTestId("catalog-list")).toContainText("ZZTEST Very Long Test Name");
  await expect(page.getByTestId("catalog-list")).toContainText("₦12,500");
});

test("4. on a phone screen the catalog does not scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/catalog");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("5. the home page shows the lab name, address and phone numbers as printed on the form", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "La Graceful Medical Laboratory" })).toBeVisible();
  await expect(page.getByText("1, College Road, Off Benin-Auchi Road, Aduwawa Quarters, B/City").first()).toBeVisible();
  await expect(page.getByText("Tel: 08058828411, 07036359661").first()).toBeVisible();
});
