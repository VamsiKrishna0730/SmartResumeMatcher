import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = fs.existsSync(path.resolve(process.cwd(), "frontend/package.json"))
  ? process.cwd()
  : path.resolve(process.cwd(), "..");

const require = createRequire(path.resolve(ROOT_DIR, "frontend/package.json"));
const { chromium } = require("playwright");

const SCREENSHOT_DIR = path.resolve(ROOT_DIR, "logs/verification-screenshots/premium-enhancement");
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
  page.setDefaultNavigationTimeout(60000);
  page.setDefaultTimeout(30000);

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(`[${page.url()}] ${msg.text()}`);
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(`[${page.url()}] ${err.message}`);
  });

  const shot = async (name) => {
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, name),
      fullPage: false,
      caret: "initial",
    });
  };

  // --- 1. DEFAULT LIGHT THEME (LAVENDER CLOUD) & PERSISTENCE ---
  await page.goto("http://localhost:3000/dashboard", { waitUntil: "load" });
  await page.getByRole("heading", { name: /Ganesh/i }).waitFor();
  await page.waitForTimeout(350);

  const initialTheme = await page.evaluate(() =>
    document.documentElement.getAttribute("data-theme")
  );
  if (initialTheme !== "lavender-cloud") {
    throw new Error(`Expected default theme to be 'lavender-cloud', got '${initialTheme}'`);
  }
  await shot("01-dashboard-lavender-cloud.png");

  // Switch to Midnight Aurora and verify persistence across reload
  await page.getByRole("button", { name: "Switch theme" }).click();
  await page.getByRole("menu", { name: "Switch theme" }).getByText("Midnight Aurora").click();
  await page.waitForTimeout(250);
  const darkTheme = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  if (darkTheme !== "midnight-aurora") {
    throw new Error(`Expected 'midnight-aurora' after switch, got '${darkTheme}'`);
  }
  await shot("02-dashboard-midnight-aurora.png");

  await page.reload({ waitUntil: "load" });
  await page.getByRole("heading", { name: /Ganesh/i }).waitFor();
  await page.waitForTimeout(600);
  const reloadedTheme = await page.evaluate(() =>
    document.documentElement.getAttribute("data-theme")
  );
  if (reloadedTheme !== "midnight-aurora") {
    throw new Error(`Theme did not persist across reload; got '${reloadedTheme}'`);
  }

  // Switch to Obsidian Intelligence
  await page.getByRole("button", { name: "Switch theme" }).click();
  await page.getByRole("menu", { name: "Switch theme" }).getByText("Obsidian Intelligence").click();
  await page.waitForTimeout(250);
  const obsidianTheme = await page.evaluate(() =>
    document.documentElement.getAttribute("data-theme")
  );
  if (obsidianTheme !== "obsidian-intelligence") {
    throw new Error(`Expected 'obsidian-intelligence', got '${obsidianTheme}'`);
  }
  await shot("03-dashboard-obsidian-intelligence.png");

  // Restore Lavender Cloud for enhanced light workspace captures
  await page.getByRole("button", { name: "Switch theme" }).click();
  await page.getByRole("menu", { name: "Switch theme" }).getByText("Lavender Cloud").click();
  await page.waitForTimeout(250);

  // --- 2. ENHANCED WORKSPACE SCREENS IN LAVENDER CLOUD ---
  await page.goto("http://localhost:3000/login", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Welcome back" }).waitFor();
  await page.waitForTimeout(250);
  await shot("04-login-lavender-cloud.png");

  await page.goto("http://localhost:3000/matches", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Match Distribution" }).waitFor();
  await page.waitForTimeout(450);
  await shot("05-matches-radar-spotlight.png");

  await page.goto("http://localhost:3000/profile", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Ganesh Rao" }).waitFor();
  await page.waitForTimeout(250);
  await shot("06-profile-lavender-cloud.png");

  await page.goto("http://localhost:3000/memory", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Interactive Career Knowledge Graph" }).waitFor();
  await page.waitForTimeout(250);
  await shot("07-memory-lavender-cloud.png");

  await page.goto("http://localhost:3000/documents", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Upload Career Documents" }).waitFor();
  await page.waitForTimeout(250);
  await shot("08-documents-lavender-cloud.png");

  await page.goto("http://localhost:3000/jobs", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Discover Opportunities" }).waitFor();
  await page.waitForTimeout(250);
  await shot("09-jobs-lavender-cloud.png");

  await page.goto("http://localhost:3000/studio/builder", { waitUntil: "load" });
  await page.getByRole("heading", { name: "AI Resume Studio" }).waitFor();
  await page.waitForTimeout(250);
  await shot("10-studio-builder-lavender-cloud.png");

  await page.goto("http://localhost:3000/notifications", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Notification Center" }).first().waitFor();
  await page.waitForTimeout(400);
  await page.getByText(/Application requiring review/i).first().waitFor();
  await page.getByText(/Missing application detail flagged/i).first().waitFor();
  await page.getByText(/Resume replacement required/i).first().waitFor();
  await shot("11-notifications-apply-agent.png");

  // --- 3. APPLY AGENT WORKSPACE (/apply-agent) & NAVIGATION ---
  await page.goto("http://localhost:3000/apply-agent", { waitUntil: "load" });
  await page.getByRole("complementary", { name: "MINI Apply Agent browser extension side panel" }).waitFor();
  await page.getByRole("link", { name: "Open Interactive Demo" }).waitFor();
  await page.waitForTimeout(250);
  await shot("12-apply-agent-workspace.png");

  // Verify expandable field groups, save progress & track application buttons
  await page.getByRole("button", { name: /Collapse groups|Expand all groups/i }).click();
  await page.getByRole("button", { name: "Save Progress" }).click();
  await page.getByRole("button", { name: "Track Application" }).click();
  await page.getByRole("button", { name: "Autofill This Form" }).click();

  // Answer Library tab CRUD + filter + sensitive declaration dialog
  await page.getByRole("button", { name: /Application Answer Library/i }).click();
  await page.getByRole("heading", { name: "Application Answer Library" }).waitFor();
  await page.waitForTimeout(200);
  await shot("13-apply-agent-answer-library.png");

  await page.locator("#lib-new-q").fill("What is your current notice period?");
  await page.locator("#lib-new-a").fill("15 days negotiable");
  await page.getByRole("button", { name: "Save Answer" }).click();
  await page.getByRole("heading", { name: "What is your current notice period?" }).waitFor();

  // Search filter
  await page.getByLabel("Search answer library").fill("notice period");
  await page.getByRole("heading", { name: "What is your current notice period?" }).waitFor();
  await page.getByLabel("Search answer library").fill("");

  // Edit newly added answer
  const noticeCard = page.locator("div.rounded-lg.p-4", {
    has: page.getByRole("heading", { name: "What is your current notice period?" }),
  });
  await noticeCard.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Edit answer for What is your current notice period?").fill("Immediate joiner");
  await noticeCard.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByText("Immediate joiner").waitFor();

  // Add sensitive entry -> test explicit opt-in confirmation modal -> delete both test entries
  await page.locator("#lib-new-q").fill("Do you require visa sponsorship for temporary roles?");
  await page.locator("#lib-new-a").fill("No sponsorship required in India");
  await page.getByLabel(/Sensitive personal declaration/i).check();
  await page.getByRole("button", { name: "Save Answer" }).click();
  const sensCard = page.locator("div.rounded-lg.p-4", {
    has: page.getByRole("heading", {
      name: "Do you require visa sponsorship for temporary roles?",
    }),
  });
  await sensCard.waitFor();
  await sensCard.getByRole("checkbox").click();
  await page.getByRole("dialog").getByText("Confirm Sensitive Declaration Reuse?").waitFor();
  await page.getByRole("button", { name: "Confirm Explicit Reuse" }).click();
  await sensCard.getByText("Reuse Enabled").waitFor();

  // Delete newly added answers with confirmation modal
  await page.getByRole("button", { name: "Delete What is your current notice period?" }).click();
  await page.getByRole("dialog").getByText("Delete Saved Application Answer?").waitFor();
  await page.getByRole("button", { name: "Delete Answer" }).click();

  await page
    .getByRole("button", { name: "Delete Do you require visa sponsorship for temporary roles?" })
    .click();
  await page.getByRole("dialog").getByText("Delete Saved Application Answer?").waitFor();
  await page.getByRole("button", { name: "Delete Answer" }).click();

  // --- 4. INTERACTIVE APPLY AGENT DEMO (/dev/apply-agent-demo) ---
  await page.goto("http://localhost:3000/dev/apply-agent-demo", { waitUntil: "load" });
  await page.locator("#demo-scenario").waitFor();

  // 4A. Complete profile scenario autofill
  await page.locator("#demo-scenario").selectOption("complete-profile");
  await page.getByRole("button", { name: "Autofill This Form" }).click();
  const filledFirst = await page.locator("#demo-first").inputValue();
  if (!filledFirst.trim()) {
    throw new Error("Expected #demo-first to be populated after Autofill This Form");
  }
  await page.waitForTimeout(250);
  await shot("14-apply-agent-demo-autofilled.png");

  // 4B. Unknown university fallback -> selects "Other" + verified fallback input (never wrong college)
  await page.locator("#demo-scenario").selectOption("unknown-university");
  await page.getByRole("button", { name: "Autofill This Form" }).click();
  await page.getByRole("button", { name: "2. Education & Scores" }).click();
  const uniSelectVal = await page.locator("#demo-uni").inputValue();
  if (uniSelectVal !== "Other") {
    throw new Error(`Expected unknown-university fallback 'Other', got '${uniSelectVal}'`);
  }
  const customUniVal = await page.locator("#demo-uni-custom").inputValue();
  if (!customUniVal.trim()) {
    throw new Error("Expected #demo-uni-custom to contain verified institution fallback");
  }
  await page.waitForTimeout(200);
  await shot("15-demo-unknown-university.png");

  // 4C. Missing SAT/ACT scores remain strictly blank
  await page.locator("#demo-scenario").selectOption("missing-test-scores");
  await page.getByRole("button", { name: "Autofill This Form" }).click();
  await page.getByRole("button", { name: "2. Education & Scores" }).click();
  const satVal = await page.locator("#demo-sat").inputValue();
  if (satVal !== "") {
    throw new Error(`Expected unavailable SAT/ACT score to stay empty, got '${satVal}'`);
  }
  await shot("16-demo-blank-test-scores.png");

  // 4D. Unsupported fields scenario warning
  await page.locator("#demo-scenario").selectOption("unsupported-fields");
  await page.getByRole("button", { name: "Autofill This Form" }).click();
  await page.getByRole("button", { name: "4. Questions & Review" }).click();
  await page.getByText("Unsupported Custom Portal Widget Detected").waitFor();
  await shot("17-demo-unsupported-fields.png");

  // 4E. Multiple eligible resumes -> Change Resume flow
  await page.locator("#demo-scenario").selectOption("multiple-eligible-resumes");
  await page.getByRole("button", { name: "3. Experience & Resume" }).click();
  await page.getByRole("button", { name: "Change Resume" }).click();
  const resumePicker = page.getByRole("region", { name: "Eligible resume options" });
  await resumePicker.waitFor();
  await resumePicker.getByRole("button").nth(1).click();
  await page.getByRole("button", { name: "Autofill This Form" }).click();
  await shot("18-demo-change-resume.png");

  // 4F. Locked (< 80% external ATS) resume blocks attachment & prevents draft leak
  await page.locator("#demo-scenario").selectOption("locked-resume");
  await page.getByRole("button", { name: "3. Experience & Resume" }).click();
  await page.getByText("Locked (< 80% ATS)").first().waitFor();
  await page.getByText("Resume Locked — Attachment Disabled").waitFor();
  const attachBtn = page.getByRole("button", { name: /Attach Resume/i });
  if (!(await attachBtn.isDisabled())) {
    throw new Error("Attach Resume button MUST be disabled when selected resume is < 80% ATS");
  }
  await page.getByText(/Locked Draft Blocked/i).waitFor();
  await shot("19-demo-locked-resume.png");

  // --- 5. SETTINGS INTEGRATIONS (/settings) ---
  await page.goto("http://localhost:3000/settings?section=apply-agent", { waitUntil: "load" });
  await page.getByRole("heading", { name: /MINI Apply Agent Preferences/i }).waitFor();
  await page.waitForTimeout(250);
  await shot("20-settings-apply-agent.png");

  await page.getByRole("button", { name: "Answer Library" }).click();
  await page.getByRole("heading", { name: "Application Answer Library" }).waitFor();
  await page.waitForTimeout(250);
  await shot("21-settings-answer-library.png");

  await page.getByRole("button", { name: "Appearance" }).click();
  await page.getByRole("button", { name: /Lavender Cloud/i }).waitFor();
  await page.waitForTimeout(250);
  await shot("22-settings-appearance-themes.png");

  // --- 6. RESPONSIVE VIEWPORTS SWEEP & MOBILE SCREENSHOTS ---
  for (const route of ["/dashboard", "/apply-agent", "/dev/apply-agent-demo", "/settings"]) {
    for (const [w, h] of VIEWPORTS) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`http://localhost:3000${route}`, { waitUntil: "load" });
      await page.waitForTimeout(200);
      await assertNoHorizontalOverflow(page, `${route} @ ${w}x${h}`);
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://localhost:3000/dashboard", { waitUntil: "load" });
  await page.waitForTimeout(250);
  await shot("23-mobile-dashboard-lavender.png");

  await page.goto("http://localhost:3000/apply-agent", { waitUntil: "load" });
  await page.waitForTimeout(250);
  await shot("24-mobile-apply-agent.png");

  await page.goto("http://localhost:3000/dev/apply-agent-demo", { waitUntil: "load" });
  await page.waitForTimeout(250);
  await shot("25-mobile-apply-agent-demo.png");

  await browser.close();

  if (consoleErrors.length > 0 || pageErrors.length > 0) {
    throw new Error(
      `Browser errors detected! consoleErrors=${JSON.stringify(consoleErrors)} pageErrors=${JSON.stringify(pageErrors)}`
    );
  }

  console.log("ALL_APPLY_AGENT_PLAYWRIGHT_CHECKS_PASSED");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
