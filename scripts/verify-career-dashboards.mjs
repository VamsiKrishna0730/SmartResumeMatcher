import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(
  path.resolve(process.cwd(), "frontend/package.json")
);
const { chromium } = require("playwright");

const SCREENSHOT_DIR = path.resolve(process.cwd(), "logs/verification-screenshots");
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

  // --- 1. MY PROFILE (/profile) ---
  await page.goto("http://localhost:3000/profile", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Ganesh Rao" }).waitFor();
  const firstNameInput = page.getByLabel("First name *");
  await page.waitForFunction(
    () => (document.querySelector('input[name="firstName"]')?.value ?? "") === "Ganesh"
  );
  await shot("01-my-profile-desktop.png");

  // Unsaved changes + Cancel & Restore test
  await firstNameInput.fill("TempName");
  await page.getByText("Unsaved changes").waitFor();
  await page.getByRole("button", { name: /Cancel & Restore/i }).click();
  if ((await firstNameInput.inputValue()) !== "Ganesh") {
    throw new Error("Profile form Cancel & Restore failed.");
  }

  // Education add + edit test
  await page.locator("#education").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Add Education" }).click();
  await page.getByLabel("Institution *").fill("IIIT Bengaluru");
  await page.getByLabel("Degree *").fill("M.Tech");
  await page.getByRole("button", { name: "Save Education" }).click();
  await page.getByText("M.Tech").first().waitFor();

  // Experience add + Fresher track check
  await page.locator("#experience").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Add Experience" }).click();
  await page.getByLabel("Job title *").fill("Platform Consultant");
  await page.getByLabel("Company name *").fill("Apex Tech");
  await page.getByRole("button", { name: "Save Experience" }).click();
  await page.getByText("Platform Consultant").waitFor();
  await shot("02-profile-education-experience.png");

  // Fresher profile completion check (freshers not penalized for missing employment -> 7 applicable checks, 100%)
  await page.getByLabel("Scenario:").selectOption("fresher");
  await page.getByText("fresher track").waitFor();
  await page.getByText("7/7 applicable checks").waitFor();
  await page.getByLabel("Scenario:").selectOption("active");

  // Skills management
  await page.locator("#skills").scrollIntoViewIfNeeded();
  await page.getByLabel("Add skill").fill("Playwright TS");
  await page.locator("#skills button[type='submit']").click();
  await page.getByText("Playwright TS").waitFor();
  await shot("03-skills-management.png");

  // Profile Editing Drawer screenshot
  await page.getByRole("button", { name: "Edit B.Tech" }).click();
  await page.getByRole("dialog", { name: "Edit education record" }).waitFor();
  await shot("04-profile-editing-drawer.png");
  await page.getByRole("button", { name: "Close education drawer" }).click();

  // Cross-dashboard link: Certificate -> Document Manager (?doc=doc-aws-cert)
  await page.locator("#certifications").scrollIntoViewIfNeeded();
  await page.getByRole("link", { name: /Open supporting certificate/i }).click();
  await page.waitForURL(/\/documents\?doc=doc-aws-cert/);
  await page.getByRole("dialog", { name: /Preview AWS_Solutions_Architect_Cert\.png/i }).waitFor();
  await page.getByRole("button", { name: "Close document preview" }).click();

  // --- 2. CAREER MEMORY (/memory) ---
  await page.goto("http://localhost:3000/memory", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Interactive Career Knowledge Graph" }).waitFor();
  await shot("05-career-memory-knowledge-graph.png");

  // Node selection + List fallback + Filter
  const skillsNode = page.getByRole("button", { name: /Technical Skills: 1 record/i });
  await skillsNode.scrollIntoViewIfNeeded();
  await skillsNode.click();
  await page.getByRole("heading", { name: "Technical Skills Records" }).waitFor();
  await shot("06-career-memory-record-details.png");

  await page.getByRole("button", { name: "list", exact: true }).click();
  await page.getByRole("button", { name: /Education/i }).first().waitFor();
  await page.getByRole("button", { name: "graph", exact: true }).click();
  await page.getByRole("button", { name: "Show all", exact: true }).click();

  await page.getByRole("button", { name: "Show information awaiting confirmation." }).click();
  await page.getByText("AWS Certified Solutions Architect – Associate").first().waitFor();
  await page.getByRole("button", { name: "Clear filter" }).click();

  // Conflict Resolution
  await page.locator("#conflicts").scrollIntoViewIfNeeded();
  await shot("07-conflict-resolution.png");
  await page.getByRole("button", { name: "Keep existing" }).click();
  await page.getByText("0 unresolved").waitFor();

  // Career Timeline
  await page.locator("#timeline").scrollIntoViewIfNeeded();
  await shot("08-career-timeline.png");

  // Cross-dashboard link: Memory -> Profile
  await page.getByRole("link", { name: "Open in Profile" }).first().click();
  await page.waitForURL(/\/profile\?section=/);

  // --- 3. DOCUMENT MANAGER (/documents) ---
  await page.goto("http://localhost:3000/documents", { waitUntil: "load" });
  const docLibHeading = page.getByRole("heading", { name: "Document Library" });
  await docLibHeading.waitFor();
  await docLibHeading.scrollIntoViewIfNeeded();
  await shot("09-document-manager-grid.png");

  // Grid -> List view switch
  await page.getByRole("button", { name: "List view" }).click();
  await page.locator("table").waitFor();
  await page.locator("table").scrollIntoViewIfNeeded();
  await shot("10-document-manager-list.png");
  await page.getByRole("button", { name: "Grid view" }).click();

  // Upload Interface: unsupported file check + valid file stage + remove
  await page.locator("#upload-zone").scrollIntoViewIfNeeded();
  const fileInput = page.getByLabel("Choose career documents");
  await fileInput.setInputFiles({
    name: "bad-script.exe",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("MZ"),
  });
  await page.getByText(/is unsupported\. Allowed:/i).waitFor();

  await fileInput.setInputFiles({
    name: "Sample_Portfolio.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64"
    ),
  });
  await page.getByText("Selected Files (1)").waitFor();
  await shot("11-upload-interface.png");
  await page.getByRole("button", { name: "Remove Sample_Portfolio.png" }).click();

  // Extraction Review Split-Screen Interface
  await page.getByRole("button", { name: "Review", exact: true }).first().click();
  await page.getByText(/Extraction Review —/i).waitFor();
  await shot("12-document-review-interface.png");
  await page.getByRole("button", { name: "Review Later" }).click();

  // --- 4. THEME SCREENSHOTS (Lavender Cloud & Obsidian Intelligence) ---
  await page.getByRole("button", { name: "Switch theme" }).click();
  await page.getByRole("menu", { name: "Switch theme" }).getByText("Lavender Cloud").click();
  await page.waitForTimeout(250);
  await page.goto("http://localhost:3000/memory", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Interactive Career Knowledge Graph" }).waitFor();
  await shot("16-light-theme-dashboard.png");

  await page.getByRole("button", { name: "Switch theme" }).click();
  await page.getByRole("menu", { name: "Switch theme" }).getByText("Obsidian Intelligence").click();
  await page.waitForTimeout(250);
  await page.goto("http://localhost:3000/profile", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Ganesh Rao" }).waitFor();
  await shot("17-obsidian-theme-dashboard.png");

  // Restore Midnight Aurora
  await page.getByRole("button", { name: "Switch theme" }).click();
  await page.getByRole("menu", { name: "Switch theme" }).getByText("Midnight Aurora").click();

  // --- 5. ALL 8 RESPONSIVE VIEWPORTS + MOBILE SCREENSHOTS ---
  for (const route of ["/profile", "/memory", "/documents"]) {
    for (const [w, h] of VIEWPORTS) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`http://localhost:3000${route}`, { waitUntil: "load" });
      await page.waitForTimeout(150);
      await assertNoHorizontalOverflow(page, `${route} @ ${w}x${h}`);
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://localhost:3000/profile", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Ganesh Rao" }).waitFor();
  await shot("13-mobile-profile.png");

  await page.goto("http://localhost:3000/memory", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Interactive Career Knowledge Graph" }).waitFor();
  await shot("14-mobile-career-memory.png");

  await page.goto("http://localhost:3000/documents", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Document Library" }).waitFor();
  await shot("15-mobile-document-manager.png");

  await browser.close();

  if (consoleErrors.length > 0 || pageErrors.length > 0) {
    throw new Error(
      `Browser errors detected! consoleErrors=${JSON.stringify(consoleErrors)} pageErrors=${JSON.stringify(pageErrors)}`
    );
  }

  console.log("ALL_PLAYWRIGHT_CHECKS_PASSED");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
