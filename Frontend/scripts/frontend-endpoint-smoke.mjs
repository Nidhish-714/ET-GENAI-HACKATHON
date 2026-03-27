import { chromium } from "playwright";

const baseUrl = "http://localhost:5175";

async function clickByText(page, role, name, timeout = 10000) {
  await page.getByRole(role, { name }).click({ timeout });
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // Login
  await page.goto(`${baseUrl}/login`, { waitUntil: "domcontentloaded" });
  await page.getByPlaceholder("Bearer token").fill("frontend-smoke-token");
  await clickByText(page, "button", "Continue");

  // Dashboard (hits /health + /api/tools)
  await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });

  // Fire planner
  await page.goto(`${baseUrl}/fire-planner`, { waitUntil: "domcontentloaded" });
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Submit");
  await page.waitForSelector("text=FIRE Plan Results", { timeout: 30000 });

  // Money Health Score
  await page.goto(`${baseUrl}/health-score`, { waitUntil: "domcontentloaded" });
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Submit");
  await page.waitForSelector("text=Money Health Score Report", { timeout: 30000 });

  // Tax Wizard
  await page.goto(`${baseUrl}/tax-wizard`, { waitUntil: "domcontentloaded" });
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Submit");
  await page.waitForSelector("text=Tax Regime Comparison", { timeout: 30000 });

  // MF X-Ray
  await page.goto(`${baseUrl}/mf-xray`, { waitUntil: "domcontentloaded" });
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Submit");
  await page.waitForSelector("text=Portfolio X-Ray Results", { timeout: 30000 });

  // Life Event Advisor
  await page.goto(`${baseUrl}/life-events`, { waitUntil: "domcontentloaded" });
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Submit");
  await page.waitForSelector("text=Life Event Plan", { timeout: 30000 });

  // Couples Planner
  await page.goto(`${baseUrl}/couples`, { waitUntil: "domcontentloaded" });
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Submit");
  await page.waitForSelector("text=Couples Financial Plan", { timeout: 30000 });

  // Chat and reset (hits /api/chat and /api/reset/:id)
  await page.goto(`${baseUrl}/chat`, { waitUntil: "domcontentloaded" });
  await page.getByPlaceholder("Ask your financial question...").fill("What should I do next month for FIRE?");
  await clickByText(page, "button", "Send");
  await page.waitForTimeout(2500);
  await clickByText(page, "button", "Reset");
  await page.waitForTimeout(1000);

  await browser.close();
  console.log("frontend-smoke:ok");
}

run().catch((error) => {
  console.error("frontend-smoke:fail", error);
  process.exit(1);
});
