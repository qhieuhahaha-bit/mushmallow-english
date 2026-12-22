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
  for (const p of ["/dashboard", "/roadmap", "/speaking", "/progress", "/mistakes", "/api", "/login", "/attempts"]) expect(sw).toContain(`"${p}"`);
  expect(sw).toContain('req.method !== "GET"');
});

test("a visited lesson page opens offline, other pages show the offline page", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium");
  await page.goto("/ielts/beginner");
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
  });
  await page.reload(); // now controlled by the worker
  await page.goto("/ielts/beginner");
  await context.setOffline(true);
  await page.goto("/ielts/beginner");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.goto("/ielts/beginner/writing").catch(() => {});
  await expect(page.getByRole("heading", { name: "Bạn đang ngoại tuyến" })).toBeVisible();
  await context.setOffline(false);
});

const PAGES = [
  "/",
  "/ielts",
  "/ielts/beginner/grammar/ib-present-simple-continuous",
  "/ielts/beginner",
  "/ielts/beginner/writing/ib-wp-t2-homework",
  "/games",
  "/roadmap",
  "/speaking",
  "/speaking/demo",
  "/speaking/mock",
  "/ielts/beginner/speaking/ib-sp-p2-a-teacher",
  "/collocations",
  "/collocations/adverb-adjective",
  "/roadmap/1",
  "/roadmap/placement",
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
