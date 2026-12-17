import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(path.resolve(process.cwd(), "frontend/package.json"));
const { chromium } = require("playwright");

const SCREENSHOT_DIR = path.resolve(
  process.cwd(),
  "logs/verification-screenshots/resume-studio"
);
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const EXECUTABLE_PATH = fs.existsSync(CHROME_PATH) ? CHROME_PATH : EDGE_PATH;

const VIEWPORTS = [
  [1920, 1080],
  [1440, 900],
  [1366, 768],
  [1280, 800],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [360, 800],
];

async function assertNoHorizontalOverflow(page, label) {
  const result = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  if (result.scrollWidth > result.clientWidth) {
    throw new Error(
      `Horizontal overflow at ${label}: scrollWidth=${result.scrollWidth} > clientWidth=${result.clientWidth}`
    );
  }
}

async function main() {
  const browser = await chromium.launch({
    executablePath: EXECUTABLE_PATH,
    headless: true,
  });

  const consoleErrors = [];
  const pageErrors = [];

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });

  const shot = async (name) => {
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, name),
      fullPage: false,
      caret: "initial",
    });
  };

  const sidebar = page.getByRole("complementary", { name: "Desktop sidebar" });

  // --- 1. RESUME BUILDER (/studio/builder) ---
  await page.goto("http://localhost:3000/studio/builder", { waitUntil: "load" });
  await page.getByRole("heading", { name: "AI Resume Studio" }).waitFor();
  await page.waitForTimeout(300);
  await shot("01-resume-builder.png");

  // Accepted job selection & Career info review
  const acceptedSection = page.getByRole("heading", { name: "1. Select Accepted Opportunity" });
  await acceptedSection.scrollIntoViewIfNeeded();
  await shot("02-accepted-job-selection.png");

  const careerSection = page.getByRole("heading", {
    name: "2. Verified Career Information Review",
  });
  await careerSection.scrollIntoViewIfNeeded();
  await shot("03-career-information-review.png");

  // Resume type & abstract layout selection
  await page
    .getByRole("heading", { name: "3. Intelligent Resume Type & Structure" })
    .scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: /Fresher Resume/i }).click();
  await shot("04-resume-type-selection.png");

  await page
    .getByRole("heading", { name: "4. AI Abstract Layout Framework" })
    .scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: /Project Focused/i }).click();
  await shot("05-intelligent-layout-selection.png");

  // Select Principal_Product_Engineer_v2 to view Missing Info placeholders & confirm one
  await page.getByLabel("Inspect resume workflow").selectOption("res-linear-v2");
  await page.locator("#missing-info").scrollIntoViewIfNeeded();
  await shot("06-missing-information-interface.png");

  await page
    .getByLabel("Response for [PROJECT_OUTCOME_REQUIRED]")
    .fill("Unified Next.js & FastAPI career intelligence prototype across 3 schemas");
  await page.getByRole("button", { name: "Confirm Information" }).first().click();

  // 12-Step Generation Workflow + Generate New Resume
  await page
    .getByRole("heading", { name: /6\. 12-Step Generation/i })
    .scrollIntoViewIfNeeded();
  await shot("07-generation-workflow.png");

  // --- 2. RESUME ANALYZER & ROASTER (/studio/analyzer) ---
  await sidebar.getByRole("link", { name: "Resume Analyzer" }).click();
  await page.waitForURL(/\/studio\/analyzer/);
  await page.getByRole("heading", { name: "Resume Roaster Diagnostics" }).waitFor();
  await page.getByLabel("Select resume for Roaster").selectOption("res-linear-v2");
  await page.waitForTimeout(250);
  await shot("08-resume-roaster-dashboard.png");

  await page
    .getByRole("heading", { name: /Identified Weaknesses/i })
    .scrollIntoViewIfNeeded();
  await shot("09-resume-weakness-analysis.png");

  await page.getByRole("button", { name: "Request Improvements" }).first().click();
  await page
    .getByRole("heading", { name: "AI Resume Improver Pipeline" })
    .scrollIntoViewIfNeeded();
  await shot("10-improvement-workflow.png");

  // --- 3. EXTERNAL ATS REPORTS (/studio/ats-reports) ---
  await sidebar.getByRole("link", { name: "ATS Reports" }).click();
  await page.waitForURL(/\/studio\/ats-reports/);
  await page.getByRole("heading", { name: "Provider Threshold Comparison" }).waitFor();
  await page.getByLabel("Inspect resume ATS report").selectOption("res-aurora-v3");
  await page.waitForTimeout(300);
  await shot("11-external-ats-dashboard.png");

  // Provider unavailable + Locked state on res-linear-v2
  await page.getByLabel("Inspect resume ATS report").selectOption("res-linear-v2");
  await page.getByText(/Release Blocked/i).waitFor();
  await shot("12-provider-unavailable-state.png");

  // Below threshold / revalidation required state
  await page.getByLabel("Inspect resume ATS report").selectOption("res-metric-v2");
  await page.getByText(/below required 80%/i).waitFor();
  await shot("13-locked-resume-state.png");

  // --- 4. MY RESUMES & VALIDATED EDITOR (/studio/resumes) ---
  await sidebar.getByRole("link", { name: "My Resumes" }).click();
  await page.waitForURL(/\/studio\/resumes/);
  await page.getByText("Aurora_Cloud_FullStack_v3").waitFor();
  await shot("14-my-resumes-grid.png");

  await page.getByRole("button", { name: "List view" }).click();
  await page.locator("table").waitFor();
  await shot("15-my-resumes-list.png");
  await page.getByRole("button", { name: "Grid view" }).click();

  // Version History Dialog
  await page.getByRole("button", { name: /Versions \(/i }).first().click();
  await page.getByText(/Version History —/i).waitFor();
  await shot("18-version-history.png");
  await page.keyboard.press("Escape");

  // Open Validated Resume Editor
  await page.getByRole("button", { name: "Open Editor" }).first().click();
  await page.getByText(/Released Baseline: v3/i).waitFor();
  await shot("16-validated-editor-design-preview.png");

  // AI Resume Assistant Command inside Editor
  await page.getByRole("button", { name: "Improve my professional summary." }).click();
  await page.getByText(/AI Resume Assistant is integration-pending/i).waitFor();
  await shot("17-ai-resume-assistant.png");

  // Edit summary -> Save as Pending Version keeps previous validated v3!
  await page.getByLabel("Edit professional summary").fill("Edited verified summary candidate test.");
  await page.getByRole("button", { name: "Save as Pending Version" }).click();
  await page.getByText("v4").first().waitFor();

  await page.getByRole("button", { name: "Close validated editor" }).click();

  // --- 5. THEME SCREENSHOTS ---
  await page.getByRole("button", { name: "Switch theme" }).click();
  await page.getByRole("menu", { name: "Switch theme" }).getByText("Lavender Cloud").click();
  await page.waitForTimeout(250);
  await page.goto("http://localhost:3000/studio/ats-reports", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Provider Threshold Comparison" }).waitFor();
  await page.waitForTimeout(350);
  await shot("21-lavender-cloud-theme.png");

  await page.getByRole("button", { name: "Switch theme" }).click();
  await page.getByRole("menu", { name: "Switch theme" }).getByText("Obsidian Intelligence").click();
  await page.waitForTimeout(250);
  await page.goto("http://localhost:3000/studio/builder", { waitUntil: "load" });
  await page.getByRole("heading", { name: "AI Resume Studio" }).waitFor();
  await page.waitForTimeout(300);
  await shot("22-obsidian-intelligence-theme.png");

  // Restore Midnight Aurora
  await page.getByRole("button", { name: "Switch theme" }).click();
  await page.getByRole("menu", { name: "Switch theme" }).getByText("Midnight Aurora").click();

  // --- 6. ALL 8 RESPONSIVE VIEWPORTS + MOBILE SCREENSHOTS ---
  for (const route of [
    "/studio/builder",
    "/studio/analyzer",
    "/studio/ats-reports",
    "/studio/resumes",
  ]) {
    for (const [w, h] of VIEWPORTS) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`http://localhost:3000${route}`, { waitUntil: "load" });
      await page.waitForTimeout(200);
      await assertNoHorizontalOverflow(page, `${route} @ ${w}x${h}`);
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://localhost:3000/studio/builder", { waitUntil: "load" });
  await page.getByRole("heading", { name: "AI Resume Studio" }).waitFor();
  await shot("19-mobile-resume-builder.png");

  await page.goto("http://localhost:3000/studio/resumes", { waitUntil: "load" });
  await page.waitForTimeout(350);
  await page.getByRole("button", { name: "Open Editor" }).first().click();
  await page.getByText(/Released Baseline: v3/i).waitFor();
  await shot("20-mobile-resume-editor.png");

  await browser.close();

  if (consoleErrors.length > 0 || pageErrors.length > 0) {
    throw new Error(
      `Browser errors detected! consoleErrors=${JSON.stringify(consoleErrors)} pageErrors=${JSON.stringify(pageErrors)}`
    );
  }

  console.log("ALL_STUDIO_PLAYWRIGHT_CHECKS_PASSED");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
