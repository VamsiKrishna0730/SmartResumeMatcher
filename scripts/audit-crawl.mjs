import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(path.resolve(process.cwd(), "frontend/package.json"));
const { chromium } = require("playwright");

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

async function main() {
  const browser = await chromium.launch({
    executablePath: EXECUTABLE_PATH,
    headless: true,
  });

  const findings = {
    routeErrors: [],
    overflows: [],
    mobileColdOverflows: [],
    zoomOverflows: [],
    a11yIssues: [],
    perfMetrics: [],
  };

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  let activeRoute = "";
  page.on("console", (msg) => {
    if (
      msg.type() === "error" ||
      (msg.type() === "warning" && msg.text().toLowerCase().includes("hydrat"))
    ) {
      findings.routeErrors.push(`${activeRoute} console.${msg.type()}: ${msg.text()}`);
    }
  });
  page.on("pageerror", (err) => {
    findings.routeErrors.push(`${activeRoute} pageerror: ${err.message}`);
  });

  for (const route of ALL_ROUTES) {
    activeRoute = route;
    await page.setViewportSize({ width: 1440, height: 900 });
    const start = Date.now();
    const resp = await page.goto(`http://localhost:3000${route}`, {
      waitUntil: "load",
      timeout: 90000,
    });
    await page.waitForTimeout(150);
    const loadMs = Date.now() - start;

    const status = resp?.status() ?? 0;
    if (status >= 400) {
      findings.routeErrors.push(`${route} HTTP ${status}`);
    }

    const diag = await page.evaluate(() => {
      const h1s = Array.from(document.querySelectorAll("h1"));
      const headings = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6")).map((el) =>
        Number(el.tagName.slice(1))
      );
      const skippedLevels = [];
      for (let i = 1; i < headings.length; i++) {
        if (headings[i] - headings[i - 1] > 1) {
          skippedLevels.push(`h${headings[i - 1]}->h${headings[i]}`);
        }
      }

      const unlabeledButtons = Array.from(document.querySelectorAll("button"))
        .filter((btn) => {
          const text = (btn.innerText || "").trim();
          const aria = (
            btn.getAttribute("aria-label") ||
            btn.getAttribute("aria-labelledby") ||
            ""
          ).trim();
          const title = (btn.getAttribute("title") || "").trim();
          return !text && !aria && !title && btn.offsetParent !== null;
        })
        .map((b) => b.outerHTML.slice(0, 120));

      const unlabeledInputs = Array.from(document.querySelectorAll("input,select,textarea"))
        .filter((el) => {
          if (el.type === "hidden" || el.offsetParent === null || el.getAttribute("aria-hidden") === "true") {
            return false;
          }
          const id = el.getAttribute("id");
          const hasFor = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : null;
          const wrappedLabel = el.closest("label");
          const aria = el.getAttribute("aria-label") || el.getAttribute("aria-labelledby");
          return !hasFor && !wrappedLabel && !aria;
        })
        .map((i) => i.outerHTML.slice(0, 120));

      const brokenImgs = Array.from(document.querySelectorAll("img")).filter(
        (img) => !img.hasAttribute("alt")
      ).length;

      return {
        h1Count: h1s.length,
        h1Text: h1s.map((h) => h.innerText.trim()),
        skippedLevels,
        unlabeledButtons,
        unlabeledInputs,
        brokenImgs,
      };
    });

    findings.perfMetrics.push({ route, status, loadMs });

    if (
      diag.h1Count !== 1 ||
      diag.skippedLevels.length > 0 ||
      diag.unlabeledButtons.length > 0 ||
      diag.unlabeledInputs.length > 0 ||
      diag.brokenImgs > 0
    ) {
      findings.a11yIssues.push({ route, ...diag });
    }

    // Live resize across all 8 viewports
    for (const [w, h] of VIEWPORTS) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(40);
      const ov = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      }));
      if (ov.sw > ov.cw) {
        findings.overflows.push(`${route} @ ${w}x${h}: ${ov.sw}>${ov.cw}`);
      }
    }

    // Simulated zoom levels at 1440px reference (125% -> 1152px, 150% -> 960px, 200% -> 720px)
    for (const zoom of [1.25, 1.5, 2.0]) {
      const effW = Math.round(1440 / zoom);
      const effH = Math.round(900 / zoom);
      await page.setViewportSize({ width: effW, height: effH });
      await page.waitForTimeout(30);
      const ov = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      }));
      if (ov.sw > ov.cw) {
        findings.zoomOverflows.push(
          `${route} @ ${Math.round(zoom * 100)}% (${effW}px): ${ov.sw}>${ov.cw}`
        );
      }
    }
  }

  // Initial mobile cold load check on representative routes
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of ["/", "/login", "/onboarding", "/dashboard", "/profile", "/memory", "/documents", "/jobs", "/matches", "/applications", "/studio/builder", "/studio/resumes", "/assistant", "/settings"]) {
    activeRoute = `mobile-cold:${route}`;
    await page.goto(`http://localhost:3000${route}`, { waitUntil: "load", timeout: 90000 });
    await page.waitForTimeout(80);
    const ov = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
    }));
    if (ov.sw > ov.cw) {
      findings.mobileColdOverflows.push(`${route} cold @ 390x844: ${ov.sw}>${ov.cw}`);
    }
  }

  // Test 404 route
  await page.setViewportSize({ width: 1440, height: 900 });
  activeRoute = "/nonexistent-route-audit";
  const r404 = await page.goto("http://localhost:3000/nonexistent-route-audit", {
    waitUntil: "load",
    timeout: 90000,
  });
  const body404 = await page.evaluate(() => document.body.innerText.slice(0, 200));
  const hasMiniBrandingOn404 = body404.includes("MINI") || body404.includes("Dashboard");

  await browser.close();

  const out = {
    routesScanned: ALL_ROUTES.length,
    status404: r404?.status(),
    hasMiniBrandingOn404,
    routeErrorCount: findings.routeErrors.length,
    routeErrors: findings.routeErrors,
    overflowCount: findings.overflows.length,
    overflows: findings.overflows,
    mobileColdOverflowCount: findings.mobileColdOverflows.length,
    mobileColdOverflows: findings.mobileColdOverflows,
    zoomOverflowCount: findings.zoomOverflows.length,
    zoomOverflows: findings.zoomOverflows,
    a11yIssueCount: findings.a11yIssues.length,
    a11yIssues: findings.a11yIssues,
    perfMetrics: findings.perfMetrics,
  };
  fs.writeFileSync("logs/audit-crawl-results.json", JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
