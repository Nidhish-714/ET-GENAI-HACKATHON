import { chromium } from "playwright";

const baseUrl = "http://localhost:5175";
const apiHost = "http://localhost:8000";

async function clickByText(page, role, name, timeout = 10000) {
  await page.getByRole(role, { name }).click({ timeout });
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const hits = new Set();

  page.on("request", (req) => {
    const url = req.url();
    if (url.startsWith(apiHost)) {
      const method = req.method();
      const path = new URL(url).pathname;
      hits.add(`${method} ${path}`);
    }
  });

  await page.goto(`${baseUrl}/login`, { waitUntil: "domcontentloaded" });
  await page.getByPlaceholder("Bearer token").fill("frontend-capture-token");
  await clickByText(page, "button", "Continue");

  await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });

  await page.goto(`${baseUrl}/fire-planner`, { waitUntil: "domcontentloaded" });
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Submit");
  await page.waitForSelector("text=FIRE Plan Results", { timeout: 30000 });

  await page.goto(`${baseUrl}/health-score`, { waitUntil: "domcontentloaded" });
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Submit");
  await page.waitForSelector("text=Money Health Score Report", { timeout: 30000 });

  await page.goto(`${baseUrl}/tax-wizard`, { waitUntil: "domcontentloaded" });
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Submit");
  await page.waitForSelector("text=Tax Regime Comparison", { timeout: 30000 });

  await page.goto(`${baseUrl}/mf-xray`, { waitUntil: "domcontentloaded" });
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Submit");
  await page.waitForSelector("text=Portfolio X-Ray Results", { timeout: 30000 });

  await page.goto(`${baseUrl}/life-events`, { waitUntil: "domcontentloaded" });
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Submit");
  await page.waitForSelector("text=Life Event Plan", { timeout: 30000 });

  await page.goto(`${baseUrl}/couples`, { waitUntil: "domcontentloaded" });
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Next");
  await clickByText(page, "button", "Submit");
  await page.waitForSelector("text=Couples Financial Plan", { timeout: 30000 });

  await page.goto(`${baseUrl}/chat`, { waitUntil: "domcontentloaded" });
  await page.getByPlaceholder("Ask your financial question...").fill("Test chat request from frontend");
  await clickByText(page, "button", "Send");
  await page.waitForTimeout(2500);
  await clickByText(page, "button", "Reset");
  await page.waitForTimeout(1200);

  await browser.close();

  const sorted = [...hits].sort();
  console.log("frontend-capture:ok");
  console.log(JSON.stringify(sorted, null, 2));
}

run().catch((error) => {
  console.error("frontend-capture:fail", error);
  process.exit(1);
});
