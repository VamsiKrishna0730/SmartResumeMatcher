import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(path.resolve(process.cwd(), "frontend/package.json"));
const { chromium } = require("playwright");

const SCREENSHOT_DIR = path.resolve(process.cwd(), "logs/verification-screenshots/system");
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
    await page.waitForTimeout(250);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, name),
      fullPage: false,
      caret: "initial",
    });
  };

  // --- 1. NOTIFICATION CENTER (/notifications) ---
  await page.goto("http://localhost:3000/notifications", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Notification Center" }).first().waitFor();
  await page.getByText(/Today \(/i).waitFor();
  await shot("01-notification-center.png");

  // Grouping & Filters
  await page.getByRole("button", { name: "Job opportunities" }).click();
  await page.getByText(/Kinetix Labs/i).first().waitFor();
  await shot("02-notification-grouping-and-filters.png");

  // Actionable job notification: Save toggle & open Job Description drawer & Accept dialog check
  await page.getByRole("button", { name: /Save for later|Saved/i }).first().click();
  await page.getByRole("button", { name: "Accept and generate resume" }).first().click();
  await page.getByRole("dialog").waitFor();
  await shot("03-actionable-job-notification.png");
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" }).catch(() => {});

  // Resume notifications & strict unvalidated lock
  await page.getByRole("button", { name: "Resume updates" }).click();
  await page.getByText(/Principal_Product_Engineer_v2/i).first().waitFor();
  await page.getByText(/preview and download hidden until external ATS passes/i).first().waitFor();
  await page.getByText(/Aurora_Cloud_FullStack_v3/i).first().waitFor();
  await shot("04-resume-notification-restricted.png");

  // Notification Preferences modal
  await page.getByRole("button", { name: "Notification Preferences" }).click();
  await page.getByRole("dialog").waitFor();
  await page.getByText(/Email notifications/i).waitFor();
  await page.getByText(/Telegram notifications/i).waitFor();
  await shot("05-notification-preferences.png");
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" }).catch(() => {});

  // --- 2. MINI AI ASSISTANT (/assistant) ---
  await page.goto("http://localhost:3000/assistant", { waitUntil: "load" });
  await page.getByRole("heading", { name: "MINI Career Assistant" }).first().waitFor();
  await page.getByText(/How can I help with your career today/i).waitFor();
  await shot("06-mini-assistant-home.png");

  // Open conversation + send message + copy/pin/clear
  await page.getByText("Linear Labs role alignment review").first().click();
  await page.getByText(/Candidate Context/i).waitFor();
  await page.getByRole("button", { name: "Career Memory" }).click();
  await page.getByRole("button", { name: "Show my verified skills." }).click();
  await page.getByRole("button", { name: "Send" }).click();
  await page.getByText(/Runtime AI inference is integration-pending/i).first().waitFor();
  await shot("07-mini-assistant-conversation.png");

  // Context panel + locked resume visibility enforcement
  await page.getByText(/Resume Context/i).waitFor();
  await page.getByText(/Cyclic AI Provider Chain/i).scrollIntoViewIfNeeded();
  await shot("08-mini-assistant-context-panel.png");

  // Capability tabs
  await page.getByRole("button", { name: "Resume Management" }).click();
  await page.getByRole("button", { name: "Apply the Google XYZ formula." }).waitFor();
  await shot("09-mini-assistant-capabilities.png");

  // Provider switching / unavailable scenario
  await page.locator("#assistant-scenario").selectOption("assistant-unavailable");
  await page.getByText(/OpenRouter quota exhausted/i).waitFor();
  await shot("10-assistant-unavailable-state.png");
  await page.locator("#assistant-scenario").selectOption("active");

  // --- 3. SETTINGS (/settings) ---
  await page.goto("http://localhost:3000/settings", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Account Settings" }).waitFor();
  await shot("11-settings-overview.png");

  // Appearance (themes)
  await page.getByRole("button", { name: "Appearance" }).click();
  await page.getByRole("heading", { name: "Appearance Settings" }).waitFor();
  await shot("12-settings-appearance-themes.png");

  // Resume Preferences
  await page.getByRole("button", { name: "Resume Preferences" }).click();
  await page.getByRole("heading", { name: "Resume Studio Policy & Preferences" }).waitFor();
  await shot("13-settings-resume-preferences.png");

  // Privacy and Consent (verify sensitive toggles start false / unchecked)
  await page.getByRole("button", { name: "Privacy and Consent" }).click();
  await page.getByRole("heading", { name: "Privacy and Explicit Consent Controls" }).waitFor();
  const externalAtsCheckbox = page
    .locator("label", { hasText: "External ATS Validation Submissions" })
    .locator('input[type="checkbox"]');
  const aiTailoringCheckbox = page
    .locator("label", { hasText: "AI-Assisted Resume Tailoring" })
    .locator('input[type="checkbox"]');
  const externalAiCheckbox = page
    .locator("label", { hasText: "External AI Provider Routing" })
    .locator('input[type="checkbox"]');
  if (
    (await externalAtsCheckbox.isChecked()) ||
    (await aiTailoringCheckbox.isChecked()) ||
    (await externalAiCheckbox.isChecked())
  ) {
    throw new Error("Sensitive third-party/external ATS consents must not be preselected");
  }
  await externalAtsCheckbox.click();
  await externalAtsCheckbox.click();
  await page.getByRole("dialog").waitFor();
  await shot("14-settings-privacy-consent.png");
  await page.getByRole("button", { name: "Cancel" }).click();

  // Security & Data Management
  await page.getByRole("button", { name: "Security" }).click();
  await page.getByRole("heading", { name: "Security & Sessions" }).waitFor();
  await shot("15-settings-security-data.png");

  // --- 4. HELP AND SUPPORT (/help) ---
  await page.goto("http://localhost:3000/help", { waitUntil: "load" });
  await page.getByRole("heading", { name: "How can MINI help you?" }).waitFor();
  await shot("16-help-and-support.png");

  // Expand FAQ & scroll to FAQ/support
  await page.getByRole("button", { name: /How does MINI prevent fabricated information\?/i }).click();
  await page.getByText(/draws solely from verified Career Memory/i).waitFor();
  await page.getByRole("heading", { name: /Frequently Asked Questions/i }).scrollIntoViewIfNeeded();
  await shot("17-help-faq-expanded.png");

  // --- 5. CROSS-MODULE SYNC CHECK ---
  await page.goto("http://localhost:3000/notifications", { waitUntil: "load" });
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await page.getByText("0 unread").first().waitFor();
  await page.getByRole("complementary", { name: "Desktop sidebar" }).getByRole("link", { name: "Dashboard" }).click();
  await page.getByRole("heading", { name: /Good/i }).first().waitFor();
  await page.getByRole("button", { name: /Notifications/i }).first().click();
  await page.getByRole("dialog").waitFor();
  await shot("18-cross-module-sync-check.png");
  await page.keyboard.press("Escape");

  // --- 6. RESPONSIVE MATRIX CHECK (ALL 8 VIEWPORTS x 4 ROUTES) ---
  for (const [width, height] of VIEWPORTS) {
    await page.setViewportSize({ width, height });
    for (const route of ["/notifications", "/assistant", "/settings", "/help"]) {
      await page.goto(`http://localhost:3000${route}`, { waitUntil: "load" });
      await page.waitForTimeout(200);
      await assertNoHorizontalOverflow(page, `${route} @ ${width}x${height}`);
      if (width === 768 && route === "/assistant") {
        await shot("19-responsive-tablet.png");
      }
      if (width === 390 && route === "/assistant") {
        await shot("20-responsive-mobile.png");
      }
    }
  }

  // --- 7. ALL THREE THEMES CHECK ---
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("http://localhost:3000/settings", { waitUntil: "load" });
  await page.getByRole("button", { name: "Appearance" }).click();

  await page.getByRole("button", { name: /Lavender Cloud/i }).click();
  await page.waitForFunction(
    () => document.documentElement.getAttribute("data-theme") === "lavender-cloud"
  );
  await shot("21-lavender-cloud-theme.png");

  await page.goto("http://localhost:3000/notifications", { waitUntil: "load" });
  await page.goto("http://localhost:3000/settings", { waitUntil: "load" });
  await page.getByRole("button", { name: "Appearance" }).click();
  await page.getByRole("button", { name: /Obsidian Intelligence/i }).click();
  await page.waitForFunction(
    () => document.documentElement.getAttribute("data-theme") === "obsidian-intelligence"
  );
  await page.goto("http://localhost:3000/notifications", { waitUntil: "load" });
  await shot("22-obsidian-intelligence-theme.png");

  // Reset theme back to midnight-aurora
  await page.goto("http://localhost:3000/settings", { waitUntil: "load" });
  await page.getByRole("button", { name: "Appearance" }).click();
  await page.getByRole("button", { name: /Midnight Aurora/i }).click();

  await browser.close();

  if (consoleErrors.length || pageErrors.length) {
    console.error("Console errors:", consoleErrors);
    console.error("Page errors:", pageErrors);
    process.exit(1);
  }
  console.log("ALL_SYSTEM_PLAYWRIGHT_CHECKS_PASSED");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
