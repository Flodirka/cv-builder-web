import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

const browserRoot = join(resolve(import.meta.dirname, ".."), ".playwright-browsers");
if (existsSync(browserRoot)) process.env.PLAYWRIGHT_BROWSERS_PATH = browserRoot;
const { chromium } = await import("playwright");
const siteUrl = process.env.CV_BUILDER_QA_URL ?? "http://localhost:4173/cv-builder-web/";
const publishedUrl = "https://flodirka.github.io/cv-builder-web/";
const marker = "PRIVATE_ANALYTICS_VERIFICATION_MARKER";
const capability = "A".repeat(43);
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ serviceWorkers: "block" });
const beacons = [];
const errors = [];

try {
  await context.route("https://flodirka.github.io/**", async (route) => {
    const url = new URL(route.request().url());
    assert(url.pathname.startsWith("/cv-builder-web/"), "Unexpected published asset path");
    const local = new URL(url.pathname.slice("/cv-builder-web/".length) + url.search, siteUrl);
    await route.fulfill({ response: await route.fetch({ url: local.href }) });
  });
  await context.route("https://cloudflareinsights.com/cdn-cgi/rum**", async (route) => {
    if (route.request().method() === "POST") beacons.push(route.request().postData() ?? "");
    await route.fulfill({
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "https://flodirka.github.io",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      }
    });
  });
  await context.route("https://cv-builder-relay.flodirka.workers.dev/**", (route) =>
    route.fulfill({
      status: 410,
      headers: { "Access-Control-Allow-Origin": "https://flodirka.github.io" },
      body: "SESSION_GONE"
    })
  );
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && /Content Security Policy|Refused to/iu.test(message.text()))
      errors.push(message.text());
  });
  await page.goto(`${publishedUrl}?private=${marker}#connect=${capability}`, { waitUntil: "load" });
  await page.locator("script[data-cv-analytics]").waitFor({ state: "attached" });
  await page.evaluate((text) => {
    document.title = text;
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    document.body.appendChild(paragraph);
  }, marker);
  for (let attempt = 0; attempt < 50 && beacons.length === 0; attempt++)
    await page.waitForTimeout(100);
  await page.goto("about:blank");
  await page.waitForTimeout(500);
  assert(beacons.length > 0, "The production beacon did not send a measurement");
  assert(
    beacons.every((body) => !body.includes(marker) && !body.includes(capability)),
    "A query, capability, document title, or page content reached analytics"
  );
  assert(errors.length === 0, `Analytics browser errors: ${errors.join("; ")}`);

  const privateContext = await browser.newContext({ serviceWorkers: "block" });
  let privateBeacons = 0;
  await privateContext.route("https://cloudflareinsights.com/cdn-cgi/rum**", async (route) => {
    privateBeacons += 1;
    await route.fulfill({ status: 204 });
  });
  await privateContext.addInitScript(() =>
    Object.defineProperty(navigator, "doNotTrack", { get: () => "1" })
  );
  await privateContext.route("https://flodirka.github.io/**", async (route) => {
    const url = new URL(route.request().url());
    const local = new URL(url.pathname.slice("/cv-builder-web/".length), siteUrl);
    await route.fulfill({ response: await route.fetch({ url: local.href }) });
  });
  const privatePage = await privateContext.newPage();
  await privatePage.goto(publishedUrl, { waitUntil: "load" });
  await privatePage.getByRole("button", { name: "Help and privacy" }).waitFor();
  await privatePage.waitForTimeout(250);
  assert(
    (await privatePage.locator("script[data-cv-analytics]").count()) === 0,
    "Do Not Track did not disable the beacon"
  );
  assert(privateBeacons === 0, "A private visitor sent an analytics request");
  await privateContext.close();
  console.log(
    JSON.stringify({
      analytics: "passed",
      capturedBeacons: beacons.length,
      privateDataExcluded: true,
      doNotTrackRespected: true,
      realMeasurementsSent: false
    })
  );
} finally {
  await browser.close();
}
