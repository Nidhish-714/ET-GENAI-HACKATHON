import { test, expect } from "@playwright/test";

test("tax wizard complete flow", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Bearer token").fill("demo-token");
  await page.getByRole("button", { name: "Continue" }).click();

  await page.goto("/tax-wizard");
  await expect(page.getByText("Tax Wizard")).toBeVisible();

  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Submit" }).click();

  await expect(page.getByText("Tax Regime Comparison")).toBeVisible();
  await expect(page.getByText("Old Regime")).toBeVisible();
  await expect(page.getByText("New Regime")).toBeVisible();
  await expect(page.getByText("RECOMMENDED")).toBeVisible();
});
