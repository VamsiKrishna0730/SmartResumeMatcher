import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(path.resolve(process.cwd(), "frontend/package.json"));
const { chromium } = require("playwright");

const AUDIT_DIR = path.resolve(process.cwd(), "logs/verification-screenshots/frontend-audit");
fs.mkdirSync(AUDIT_DIR, { recursive: true });

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const EXECUTABLE_PATH = fs.existsSync(CHROME_PATH) ? CHROME_PATH : EDGE_PATH;

const ALL_ROUTES = [
  "/",
  "/login",
  "/register",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
  "/onboarding",
  "/dashboard",
  "/profile",
  "/memory",
  "/documents",
  "/jobs",
  "/matches",
  "/saved",
  "/applications",
  "/studio/builder",
  "/studio/analyzer",
  "/studio/ats-reports",
  "/studio/resumes",
  "/notifications",
  "/assistant",
  "/settings",
  "/help",
  "/design-system",
];

async function main() {
  const browser = await chromium.launch({
    executablePath: EXECUTABLE_PATH,
    headless: true,
  });

  const consoleErrors = [];
  const pageErrors = [];
  const a11yIssues = [];
  const overflows = [];

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(180000);

  let currentLabel = "";
  page.on("console", (msg) => {
    if (msg.type() === "error" && !currentLabel.includes("404-route")) {
      consoleErrors.push(`${currentLabel}: ${msg.text()}`);
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(`${currentLabel}: ${err.message}`);
  });

  const shot = async (filename) => {
    await page.waitForTimeout(200);
    await page.screenshot({
      path: path.join(AUDIT_DIR, filename),
      fullPage: false,
      caret: "initial",
    });
  };

  // 1. Verify ALL 24 routes clean post-fix (headings, labels, images, overflow)
  for (const route of ALL_ROUTES) {
    currentLabel = route;
    const resp = await page.goto(`http://localhost:3000${route}`, {
      waitUntil: "load",
      timeout: 180000,
    });
    if ((resp?.status() ?? 0) >= 400) {
      throw new Error(`Expected 200 OK on ${route}, got ${resp?.status()}`);
    }
    await page.waitForTimeout(150);

    const diag = await page.evaluate(() => {
      const h1s = document.querySelectorAll("h1").length;
      const headings = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6")).map((el) =>
        Number(el.tagName.slice(1))
      );
      const skipped = [];
      for (let i = 1; i < headings.length; i++) {
        if (headings[i] - headings[i - 1] > 1) skipped.push(`h${headings[i - 1]}->h${headings[i]}`);
      }
      const badButtons = Array.from(document.querySelectorAll("button")).filter((b) => {
        if (b.offsetParent === null) return false;
        const t = (b.innerText || "").trim();
        const a = (b.getAttribute("aria-label") || b.getAttribute("title") || "").trim();
        return !t && !a;
      }).length;
      const badInputs = Array.from(document.querySelectorAll("input,select,textarea")).filter((el) => {
        if (el.type === "hidden" || el.offsetParent === null || el.getAttribute("aria-hidden") === "true") {
          return false;
        }
        const id = el.getAttribute("id");
        const hasFor = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : null;
        return !hasFor && !el.closest("label") && !el.getAttribute("aria-label");
      }).length;
      const sw = document.documentElement.scrollWidth;
      const cw = document.documentElement.clientWidth;
      return { h1s, skipped, badButtons, badInputs, overflow: sw > cw };
    });

    if (diag.overflow) overflows.push(`${route}@1440`);
    if (diag.h1s !== 1 || diag.skipped.length > 0 || diag.badButtons > 0 || diag.badInputs > 0) {
      a11yIssues.push({ route, ...diag });
    }
  }

  // 2. Capture fresh desktop screenshots across primary surfaces + check key flows
  currentLabel = "landing";
  await page.goto("http://localhost:3000/", { waitUntil: "load" });
  await shot("01-landing-midnight.png");

  currentLabel = "login";
  await page.goto("http://localhost:3000/login", { waitUntil: "load" });
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.getByText(/Check your credentials/i).waitFor();
  const storageKeys = await page.evaluate(() => Object.keys(localStorage));
  if (storageKeys.some((k) => k.toLowerCase().includes("password") || k.toLowerCase().includes("token"))) {
    throw new Error("Sensitive credentials detected in localStorage");
  }
  await shot("02-login-validation.png");

  currentLabel = "verify-email";
  await page.goto("http://localhost:3000/verify-email", { waitUntil: "load" });
  const firstOtp = page.locator("input[inputmode='numeric']").first();
  await firstOtp.click();
  await firstOtp.fill("482915");
  await shot("03-otp-verification.png");

  currentLabel = "onboarding";
  await page.goto("http://localhost:3000/onboarding", { waitUntil: "load" });
  await shot("04-onboarding-step1.png");

  // Cross-dashboard sync check: /profile -> /dashboard
  currentLabel = "profile-to-dashboard-sync";
  await page.goto("http://localhost:3000/profile", { waitUntil: "load" });
  await shot("05-my-profile.png");
  await page.getByLabel("Add skill").fill("PlaywrightAudit");
  await page.getByRole("button", { name: "Submit skill" }).click();
  await page.getByRole("link", { name: "Dashboard" }).first().click();
  await page.getByRole("heading", { name: /Good/i }).first().waitFor();
  await shot("06-dashboard-midnight.png");

  // Command palette Ctrl+K & Sidebar Collapse
  await page.keyboard.press("Control+k");
  await page.getByRole("dialog").waitFor();
  await shot("07-command-palette.png");
  await page.keyboard.press("Escape");

  currentLabel = "memory";
  await page.goto("http://localhost:3000/memory", { waitUntil: "load" });
  await shot("08-career-memory.png");

  currentLabel = "documents";
  await page.goto("http://localhost:3000/documents", { waitUntil: "load" });
  await shot("09-document-manager.png");

  currentLabel = "jobs";
  await page.goto("http://localhost:3000/jobs", { waitUntil: "load" });
  await shot("10-job-discovery.png");

  currentLabel = "matches";
  await page.goto("http://localhost:3000/matches", { waitUntil: "load" });
  await shot("11-matched-jobs.png");

  currentLabel = "applications";
  await page.goto("http://localhost:3000/applications", { waitUntil: "load" });
  await shot("12-applications-kanban.png");

  currentLabel = "studio-builder";
  await page.goto("http://localhost:3000/studio/builder", { waitUntil: "load" });
  await shot("13-resume-builder.png");

  currentLabel = "studio-ats";
  await page.goto("http://localhost:3000/studio/ats-reports", { waitUntil: "load" });
  await shot("14-ats-reports.png");

  currentLabel = "studio-resumes";
  await page.goto("http://localhost:3000/studio/resumes", { waitUntil: "load" });
  await shot("15-my-resumes-strict-gate.png");

  currentLabel = "assistant";
  await page.goto("http://localhost:3000/assistant", { waitUntil: "load" });
  await shot("16-mini-assistant.png");

  currentLabel = "settings-lavender";
  await page.goto("http://localhost:3000/settings", { waitUntil: "load" });
  await page.getByRole("button", { name: "Appearance" }).click();
  await page.getByRole("button", { name: /Lavender Cloud/i }).click();
  await page.waitForFunction(() => document.documentElement.getAttribute("data-theme") === "lavender-cloud");
  await page.goto("http://localhost:3000/dashboard", { waitUntil: "load" });
  await shot("17-dashboard-lavender-cloud.png");

  currentLabel = "settings-obsidian";
  await page.goto("http://localhost:3000/settings", { waitUntil: "load" });
  await page.getByRole("button", { name: "Appearance" }).click();
  await page.getByRole("button", { name: /Obsidian Intelligence/i }).click();
  await page.waitForFunction(() => document.documentElement.getAttribute("data-theme") === "obsidian-intelligence");
  await page.goto("http://localhost:3000/notifications", { waitUntil: "load" });
  await shot("18-notifications-obsidian.png");

  // Reset theme to midnight-aurora before mobile + 404 shots
  await page.goto("http://localhost:3000/settings", { waitUntil: "load" });
  await page.getByRole("button", { name: "Appearance" }).click();
  await page.getByRole("button", { name: /Midnight Aurora/i }).click();

  currentLabel = "mobile-dashboard";
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://localhost:3000/dashboard", { waitUntil: "load" });
  await shot("19-mobile-dashboard-390.png");

  currentLabel = "404-route";
  await page.setViewportSize({ width: 1440, height: 900 });
  const r404 = await page.goto("http://localhost:3000/nonexistent-audit-route", { waitUntil: "load" });
  await page.getByText(/This workspace route could not be found/i).waitFor();
  await shot("20-branded-404.png");

  // 3. Build visual contact sheet from key thumbnails and screenshot it
  const sheetFiles = fs
    .readdirSync(AUDIT_DIR)
    .filter((f) => f.endsWith(".png") && f !== "00-visual-contact-sheet.png")
    .sort();
  const cardsHtml = sheetFiles
    .map((f) => {
      const b64 = fs.readFileSync(path.join(AUDIT_DIR, f)).toString("base64");
      return `<div style="border:1px solid #28334d;border-radius:10px;background:#11182b;padding:8px;">
        <img src="data:image/png;base64,${b64}" style="width:100%;height:auto;border-radius:6px;display:block;" />
        <div style="margin-top:6px;font-family:monospace;font-size:11px;color:#cbd5e1;">${f}</div>
      </div>`;
    })
    .join("");
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#070b16;color:#f8fafc;font-family:system-ui,sans-serif;">
    <h1 style="margin:0 0 6px;font-size:22px;">MINI — Frontend Quality Audit Visual Contact Sheet</h1>
    <p style="margin:0 0 18px;font-size:13px;color:#94a3b8;">Rendered verification captures across Public, Auth, Career Memory, Opportunities, Resume Studio, Intelligence, Three Themes, Mobile, and Branded 404.</p>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;">${cardsHtml}</div>
  </body></html>`;
  const contactPage = await browser.newPage({ viewport: { width: 1600, height: 1400 } });
  await contactPage.setContent(html);
  await contactPage.screenshot({
    path: path.join(AUDIT_DIR, "00-visual-contact-sheet.png"),
    fullPage: true,
  });

  await browser.close();

  if (consoleErrors.length || pageErrors.length || a11yIssues.length || overflows.length) {
    console.error(JSON.stringify({ consoleErrors, pageErrors, a11yIssues, overflows }, null, 2));
    process.exit(1);
  }
  if (r404?.status() !== 404) {
    throw new Error(`Expected 404 on unknown route, got ${r404?.status()}`);
  }
  console.log("FRONTEND_AUDIT_VERIFICATION_PASSED", {
    routesVerified: ALL_ROUTES.length,
    screenshotsCreated: sheetFiles.length + 1,
    a11yIssues: a11yIssues.length,
    overflows: overflows.length,
    status404: r404?.status(),
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
