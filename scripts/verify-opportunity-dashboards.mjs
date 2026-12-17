import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(path.resolve(process.cwd(), "frontend/package.json"));
const { chromium } = require("playwright");

const SCREENSHOT_DIR = path.resolve(
  process.cwd(),
  "logs/verification-screenshots/opportunities"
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
    if (msg.type() === "error") consoleErrors.push(`${page.url()} :: ${msg.text().slice(0, 400)}`);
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

  // --- 1. JOB DISCOVERY (/jobs) ---
  await page.goto("http://localhost:3000/jobs", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Discover Opportunities" }).waitFor();
  await page.waitForTimeout(300);
  await shot("01-job-discovery-desktop.png");

  // Duplicate group & unmerged similar titles check
  await page.getByText("Grouped (2 sources)").waitFor();
  await page.getByText("Aurora Cloud AI").first().waitFor();
  await page.getByText("Nimbus Data Systems").first().waitFor();

  // Expired job action guard
  await page.getByRole("button", { name: /Lead Platform Architect \(Closed\)/i }).click();
  const acceptExpiredBtn = page.getByRole("button", { name: /Accept and generate resume/i });
  if (!(await acceptExpiredBtn.isDisabled())) {
    throw new Error("Expired job Accept button was not disabled!");
  }

  // Detail workspace on active role (scroll action footer into view cleanly)
  await page.getByRole("button", { name: /Senior Full-Stack Engineer/i }).first().click();
  await page.getByText("Mandatory Qualifications", { exact: true }).scrollIntoViewIfNeeded();
  await shot("03-job-detail-workspace.png");

  // Advanced Filters + Reset
  await page.getByRole("button", { name: /Advanced Filters/i }).click();
  await page.locator("#advanced-filters-panel").waitFor();
  await page.getByLabel("Work arrangement filter").selectOption("Remote");
  await shot("02-advanced-filters.png");
  await page.getByRole("button", { name: "Reset all filters" }).click();

  // Sort check
  await page.getByLabel("Sort opportunities").selectOption("latest");
  await page.getByLabel("Sort opportunities").selectOption("relevance");

  // Source Management Drawer + Escape keyboard close
  await page.getByRole("button", { name: /Connected Sources/i }).click();
  await page.getByRole("dialog", { name: "Connected job sources management" }).waitFor();
  await shot("04-job-source-management.png");
  await page.keyboard.press("Escape");

  // Manual Job Description Modal
  await page.getByRole("button", { name: /Add Job Manually/i }).click();
  await page.getByRole("heading", { name: "Add Job Description Manually" }).waitFor();
  await shot("05-manual-job-description-entry.png");
  await page.getByLabel("Job title *").fill("Staff Systems Engineer");
  await page.getByLabel("Company name *").fill("PulseGrid AI");
  await page
    .getByLabel("Paste job description *")
    .fill("Architect low-latency TypeScript and FastAPI systems with PostgreSQL telemetry.");
  await page.getByRole("button", { name: "Save Manual Job" }).click();
  await page.getByText("Staff Systems Engineer").first().waitFor();

  // Save Kinetix Labs via /jobs for cross-dashboard verification in /saved
  await page.getByRole("button", { name: /Associate Software Engineer/i }).first().click();
  await page.getByRole("button", { name: "Save for later" }).click();
  await page.waitForTimeout(150);

  // Navigate via sidebar Link -> Matched Jobs (preserves in-memory session!)
  const sidebar = page.getByRole("complementary", { name: "Desktop sidebar" });
  await sidebar.getByRole("link", { name: "Matched Jobs" }).click();
  await page.waitForURL(/\/matches/);
  await page.getByRole("heading", { name: "Match Distribution" }).waitFor();
  await page.waitForTimeout(300);
  await shot("06-matched-jobs-dashboard.png");

  // Match Score Explanation screenshot
  await page.getByText("Needs Clarification (Not Lack of Skill)").waitFor();
  await shot("07-match-score-explanation.png");

  // Job Comparison (select 2 jobs and capture table)
  const compareBtns = page.getByRole("button", { name: "Compare", exact: true });
  await compareBtns.nth(0).click();
  await compareBtns.nth(1).click();
  const scoreCell = page.getByRole("cell", { name: "Career Match Score" });
  await scoreCell.waitFor();
  await scoreCell.scrollIntoViewIfNeeded();
  await shot("08-job-comparison.png");

  // Candidate Approval Dialog: Cancel then Confirm & Duplicate Prevention
  await page
    .getByRole("button", { name: /Accept and generate resume/i })
    .nth(1)
    .click();
  await page.getByText("Expected Future Resume Generation & External ATS Workflow").waitFor();
  await shot("09-candidate-approval-dialog.png");
  await page.getByRole("button", { name: "Cancel" }).click();

  // Now confirm acceptance on Associate Software Engineer specifically
  const kinetixCard = page
    .locator("div")
    .filter({ has: page.getByRole("heading", { name: "Associate Software Engineer" }) })
    .filter({ has: page.getByRole("button", { name: /Accept and generate resume/i }) })
    .last();
  await kinetixCard.getByRole("button", { name: /Accept and generate resume/i }).click();
  await page.getByRole("button", { name: "Confirm and generate resume" }).click();

  const kinetixAcceptedCard = page
    .locator("div")
    .filter({ has: page.getByRole("heading", { name: "Associate Software Engineer" }) })
    .filter({ has: page.getByRole("button", { name: /Accepted \(View Workflow\)/i }) })
    .last();
  await kinetixAcceptedCard.getByRole("button", { name: /Accepted \(View Workflow\)/i }).waitFor();

  // Duplicate acceptance prevention check: opening workflow again disables confirm
  await kinetixAcceptedCard.getByRole("button", { name: /Accepted \(View Workflow\)/i }).click();
  const alreadyBtn = page.getByRole("button", { name: "Already Accepted" });
  if (!(await alreadyBtn.isDisabled())) {
    throw new Error("Duplicate acceptance was not blocked!");
  }
  await page.getByRole("button", { name: "Cancel" }).click();

  // Navigate via sidebar Link -> Saved Jobs (/saved) and verify Kinetix is synced!
  await sidebar.getByRole("link", { name: "Saved Jobs" }).click();
  await page.waitForURL(/\/saved/);
  await page.getByText("Associate Software Engineer").first().waitFor();
  await page.waitForTimeout(250);
  await shot("10-saved-jobs.png");

  // Navigate via sidebar Link -> My Applications (/applications)
  await sidebar.getByRole("link", { name: "My Applications" }).click();
  await page.waitForURL(/\/applications/);
  await page.getByRole("region", { name: "Application Kanban board" }).or(page.locator("[aria-label='Application Kanban board']")).waitFor();
  // Verify newly accepted Associate Software Engineer appears in Kanban
  await page.getByText("Associate Software Engineer").first().waitFor();
  await shot("11-application-kanban-board.png");

  // Switch to Table View
  await page.getByRole("button", { name: "Table View" }).click();
  await page.locator("table").waitFor();
  await shot("12-application-table.png");

  // Open Detail Drawer on ATS-locked Linear Labs application
  await page.getByRole("button", { name: "Details" }).first().click();
  await page.getByText(/Locked — Unvalidated/i).waitFor();
  await shot("13-application-detail-drawer.png");

  // Add Follow-up Reminder in Drawer
  await page.locator("#followups").scrollIntoViewIfNeeded();
  await page.getByLabel("Follow-up title").fill("Send portfolio note");
  await page.getByRole("button", { name: "Add Follow-up Reminder" }).click();
  await page.getByText("Send portfolio note").waitFor();
  await shot("14-follow-up-management.png");
  await page.getByRole("button", { name: "Close application details" }).click();

  // Switch back to Kanban and verify status transition confirmation modal for Rejected
  await page.getByRole("button", { name: "Kanban Board" }).click();
  await page.getByLabel("Change status for Associate Software Engineer").selectOption("Applied");
  await page.getByLabel("Change status for Associate Software Engineer").selectOption("Withdrawn");
  await page.getByRole("heading", { name: /Confirm Sensitive Status Transition/i }).waitFor();
  await page.getByRole("button", { name: "Confirm Transition" }).click();

  // --- THEME SCREENSHOTS (Lavender Cloud & Obsidian Intelligence) ---
  await page.getByRole("button", { name: "Switch theme" }).click();
  await page.getByRole("menu", { name: "Switch theme" }).getByText("Lavender Cloud").click();
  await page.waitForTimeout(250);
  await page.goto("http://localhost:3000/matches", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Match Distribution" }).waitFor();
  await page.waitForTimeout(450);
  await shot("18-lavender-cloud-theme.png");

  await page.getByRole("button", { name: "Switch theme" }).click();
  await page.getByRole("menu", { name: "Switch theme" }).getByText("Obsidian Intelligence").click();
  await page.waitForTimeout(250);
  await page.goto("http://localhost:3000/jobs", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Discover Opportunities" }).waitFor();
  await page.waitForTimeout(250);
  await shot("19-obsidian-intelligence-theme.png");

  // Restore Midnight Aurora + capture Empty Candidate State on /matches
  await page.getByRole("button", { name: "Switch theme" }).click();
  await page.getByRole("menu", { name: "Switch theme" }).getByText("Midnight Aurora").click();
  await page.goto("http://localhost:3000/matches", { waitUntil: "load" });
  await page.waitForTimeout(400);
  await page.locator("#matches-scenario").selectOption("new-candidate");
  await page.getByText("Build Career Memory to unlock job matching").waitFor();
  await shot("20-empty-candidate-state.png");
  await page.locator("#matches-scenario").selectOption("active");

  // --- ALL 8 RESPONSIVE VIEWPORTS + MOBILE SCREENSHOTS ---
  for (const route of ["/jobs", "/matches", "/saved", "/applications"]) {
    for (const [w, h] of VIEWPORTS) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`http://localhost:3000${route}`, { waitUntil: "load" });
      await page.waitForTimeout(200);
      await assertNoHorizontalOverflow(page, `${route} @ ${w}x${h}`);
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://localhost:3000/jobs", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Discover Opportunities" }).waitFor();
  await shot("15-mobile-job-discovery.png");

  await page.goto("http://localhost:3000/matches", { waitUntil: "load" });
  await page.getByRole("heading", { name: "Match Distribution" }).waitFor();
  await shot("16-mobile-matched-jobs.png");

  await page.goto("http://localhost:3000/applications", { waitUntil: "load" });
  await page.getByText("Principal Product Engineer").waitFor();
  await shot("17-mobile-application-tracker.png");

  await browser.close();

  if (consoleErrors.length > 0 || pageErrors.length > 0) {
    throw new Error(
      `Browser errors detected! consoleErrors=${JSON.stringify(consoleErrors)} pageErrors=${JSON.stringify(pageErrors)}`
    );
  }

  console.log("ALL_OPPORTUNITY_PLAYWRIGHT_CHECKS_PASSED");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
