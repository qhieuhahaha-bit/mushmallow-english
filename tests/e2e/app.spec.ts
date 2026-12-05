import { expect, test, type Page } from "@playwright/test";

const ROUTES: { path: string; heading: RegExp }[] = [
  { path: "/", heading: /^Mushmallow English$/ },
  { path: "/dashboard", heading: /Chào mừng đến với Mushmallow English/ },
  { path: "/foundation", heading: /Tiếng Anh phổ thông lớp 6 – 12/ },
  { path: "/foundation/6", heading: /^Lớp 6$/ },
  { path: "/foundation/12", heading: /^Lớp 12$/ },
  { path: "/ielts", heading: /Luyện thi IELTS theo 4 cấp độ/ },
  { path: "/ielts/beginner", heading: /IELTS Beginner/ },
  { path: "/ielts/advanced", heading: /IELTS Advanced/ },
  { path: "/tests", heading: /Test Center/ },
  { path: "/games", heading: /Trò chơi ôn tập/ },
  { path: "/review", heading: /Ôn tập hôm nay/ },
  { path: "/notebook", heading: /Sổ từ vựng/ },
  { path: "/mistakes", heading: /Sổ lỗi sai/ },
  { path: "/settings", heading: /Cài đặt/ },
  { path: "/design", heading: /Hệ thống thiết kế/ },
];

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  return errors;
}

for (const { path, heading } of ROUTES) {
  test(`renders ${path} without errors`, async ({ page }) => {
    const errors = collectErrors(page);
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("unknown grade and level return the not-found page", async ({ page }) => {
  for (const path of ["/foundation/5", "/foundation/abc", "/ielts/expert"]) {
    await page.goto(path);
    await expect(page.getByText("Không tìm thấy trang")).toBeVisible();
  }
});

test("landing page shows the slogan and leads into the app", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Smooth and Sweet", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Vào học" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("IPA appears only for levels below band 6.0", async ({ page }) => {
  await page.goto("/ielts/beginner");
  await expect(page.getByText("Phát âm IPA", { exact: true })).toBeVisible();
  await page.goto("/ielts/upper-intermediate");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("IELTS Upper-Intermediate");
  await expect(page.getByText("Phát âm IPA", { exact: true })).toHaveCount(0);
});

test("search finds pages typed without Vietnamese accents", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Tìm kiếm/ }).click();
  const input = page.getByPlaceholder(/Gõ tiếng Anh hoặc tiếng Việt/);
  await input.fill("so loi sai");
  await page.getByRole("option", { name: /Sổ lỗi sai/ }).click();
  await expect(page).toHaveURL(/\/mistakes$/);

  await page.keyboard.press("Control+k");
  await input.fill("lop 9");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/foundation\/9$/);
});

test("search says so when nothing matches", async ({ page }) => {
  await page.goto("/dashboard");
  await page.waitForLoadState("networkidle"); // shortcut listener attaches after hydration
  await page.keyboard.press("Control+k");
  await page.getByPlaceholder(/Gõ tiếng Anh hoặc tiếng Việt/).fill("xyzxyz");
  await expect(page.getByText("Không tìm thấy kết quả phù hợp.")).toBeVisible();
});

test("dark mode is applied, persisted and restored before paint", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/settings");
  await page.getByText("Tối", { exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByText("Sáng", { exact: true }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  expect(errors).toEqual([]);
});

test.describe("desktop layout", () => {
  test.skip(({ isMobile }) => isMobile, "desktop only");

  test("sidebar navigation marks the current page", async ({ page }) => {
    await page.goto("/dashboard");
    const sidebar = page.getByRole("navigation", { name: "Điều hướng chính" });
    await sidebar.getByRole("link", { name: "IELTS Academy" }).click();
    await expect(page).toHaveURL(/\/ielts$/);
    await expect(sidebar.getByRole("link", { name: "IELTS Academy" })).toHaveAttribute("aria-current", "page");
  });

  test("sidebar collapse is remembered", async ({ page }) => {
    await page.goto("/dashboard");
    await page.getByRole("button", { name: /Thu gọn hoặc mở rộng/ }).click();
    await expect(page.locator("html")).toHaveAttribute("data-sidebar", "collapsed");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-sidebar", "collapsed");
    await page.getByRole("button", { name: /Thu gọn hoặc mở rộng/ }).click();
    await expect(page.locator("html")).not.toHaveAttribute("data-sidebar", "collapsed");
  });
});

test.describe("mobile layout", () => {
  test.skip(({ isMobile }) => !isMobile, "mobile only");

  test("bottom navigation works", async ({ page }) => {
    await page.goto("/dashboard");
    const bottom = page.getByRole("navigation", { name: "Điều hướng nhanh" });
    await expect(bottom).toBeVisible();
    await bottom.getByRole("link", { name: "IELTS" }).click();
    await expect(page).toHaveURL(/\/ielts$/);
  });

  test("menu sheet opens and closes after navigating", async ({ page }) => {
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Mở menu điều hướng" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("link", { name: "Test Center" }).click();
    await expect(page).toHaveURL(/\/tests$/);
    await expect(dialog).toBeHidden();
  });

  test("pages do not scroll sideways", async ({ page }) => {
    for (const path of ["/dashboard", "/design", "/foundation/6", "/ielts/beginner"]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});
