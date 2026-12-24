import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("manifest, icons and offline page are served", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBe(true);
  const m = await res.json();
  expect(m.display).toBe("standalone");
  for (const icon of m.icons) expect((await request.get(icon.src)).ok()).toBe(true);
  expect((await request.get("/offline")).ok()).toBe(true);
});

test("the service worker never caches personal or API routes", async ({ request }) => {
  const sw = await (await request.get("/sw.js")).text();
  for (const p of ["/dashboard", "/mistakes", "/api", "/login", "/attempts"]) expect(sw).toContain(`"${p}"`);
  expect(sw).toContain('req.method !== "GET"');
});

test("a visited lesson page opens offline, other pages show the offline page", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium");
  await page.goto("/foundation/6");
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
  });
  await page.reload(); // now controlled by the worker
  await page.goto("/foundation/6");
  await context.setOffline(true);
  await page.goto("/foundation/6");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.goto("/ielts/beginner/writing").catch(() => {});
  await expect(page.getByRole("heading", { name: "Bạn đang ngoại tuyến" })).toBeVisible();
  await context.setOffline(false);
});

const PAGES = [
  "/",
  "/foundation/6",
  "/foundation/6/exercises",
  "/ielts/beginner",
  "/ielts/beginner/writing/ib-wp-t2-homework",
  "/games",
  "/tests",
  "/login",
  "/offline",
];
for (const path of PAGES) {
  test(`no serious accessibility violations: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}

test("Mushmallow Chinese keeps opened pages offline", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium");
  await page.goto("/chinese");
  await page.evaluate(() => navigator.serviceWorker.ready);
  // Opened by moving inside the app, so its HTML was never loaded by the browser itself.
  await page.getByRole("link", { name: /^Cẩm nang/ }).last().click();
  await expect(page).toHaveURL(/\/chinese\/cam-nang$/);
  await page.waitForFunction(async () => Boolean(await caches.match("/chinese/cam-nang")));
  await page.waitForFunction(async () => Boolean(await caches.match("/chinese")));

  await context.setOffline(true);
  await page.goto("/chinese/cam-nang");
  await expect(page.getByRole("heading", { level: 1, name: "Cẩm nang" })).toBeVisible();
  await page.goto("/chinese");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/chinese/hsk/3/9");
  await expect(page.getByRole("heading", { name: "Đang ngoại tuyến" })).toBeVisible();
  await context.setOffline(false);
});
