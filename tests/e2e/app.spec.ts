import { expect, test, type Page } from "@playwright/test";

const ROUTES: { path: string; heading: RegExp }[] = [
  { path: "/", heading: /^Mushmallow English$/ },
  { path: "/foundation", heading: /Tiếng Anh phổ thông lớp 6 – 12/ },
  { path: "/foundation/6", heading: /^Lớp 6$/ },
  { path: "/foundation/12", heading: /^Lớp 12$/ },
  { path: "/ielts", heading: /Luyện thi IELTS theo 4 cấp độ/ },
  { path: "/ielts/beginner", heading: /IELTS Beginner/ },
  { path: "/ielts/advanced", heading: /IELTS Advanced/ },
  { path: "/tests", heading: /Test Center/ },
  { path: "/games", heading: /Trò chơi ôn tập/ },
  { path: "/settings", heading: /Cài đặt/ },
  { path: "/design", heading: /Hệ thống thiết kế/ },
  { path: "/login", heading: /^Đăng nhập$/ },
  { path: "/signup", heading: /^Tạo tài khoản$/ },
  { path: "/forgot-password", heading: /^Quên mật khẩu$/ },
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
  await page.getByRole("link", { name: "Học thử không cần tài khoản" }).click();
  await expect(page).toHaveURL(/\/foundation$/);
  await page.goto("/");
  await page.getByRole("link", { name: "Bắt đầu miễn phí" }).click();
  await expect(page).toHaveURL(/\/signup$/);
});

test("IPA appears only for levels below band 6.0", async ({ page }) => {
  await page.goto("/ielts/beginner");
  await expect(page.getByText("Phát âm IPA", { exact: true })).toBeVisible();
  await page.goto("/ielts/upper-intermediate");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("IELTS Upper-Intermediate");
  await expect(page.getByText("Phát âm IPA", { exact: true })).toHaveCount(0);
});

test("search finds pages typed without Vietnamese accents", async ({ page }) => {
  await page.goto("/foundation");
  await page.getByRole("button", { name: /Tìm kiếm/ }).click();
  const input = page.getByPlaceholder(/Gõ tiếng Anh hoặc tiếng Việt/);
  await input.fill("tro choi");
  await page
    .getByRole("option", { name: /Trò chơi/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/games$/);

  await page.keyboard.press("Control+k");
  await input.fill("lop 9");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/foundation\/9$/);
});

test("search says so when nothing matches", async ({ page }) => {
  await page.goto("/foundation");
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
    await page.goto("/foundation");
    const sidebar = page.getByRole("navigation", { name: "Điều hướng chính" });
    await sidebar.getByRole("link", { name: "IELTS Academy" }).click();
    await expect(page).toHaveURL(/\/ielts$/);
    await expect(sidebar.getByRole("link", { name: "IELTS Academy" })).toHaveAttribute("aria-current", "page");
  });

  test("sidebar collapse is remembered", async ({ page }) => {
    await page.goto("/foundation");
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
    await page.goto("/foundation");
    const bottom = page.getByRole("navigation", { name: "Điều hướng nhanh" });
    await expect(bottom).toBeVisible();
    await bottom.getByRole("link", { name: "IELTS" }).click();
    await expect(page).toHaveURL(/\/ielts$/);
  });

  test("menu sheet opens and closes after navigating", async ({ page }) => {
    await page.goto("/foundation");
    await page.getByRole("button", { name: "Mở menu điều hướng" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("link", { name: "Test Center" }).click();
    await expect(page).toHaveURL(/\/tests$/);
    await expect(dialog).toBeHidden();
  });

  test("pages do not scroll sideways", async ({ page }) => {
    for (const path of ["/login", "/signup", "/design", "/foundation/6", "/ielts/beginner"]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});

test.describe("accounts", () => {
  test("personal pages send guests to login and remember the destination", async ({ page }) => {
    for (const path of ["/dashboard", "/review", "/notebook", "/mistakes", "/onboarding"]) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path)}$`));
      await expect(page.getByRole("heading", { level: 1, name: "Đăng nhập" })).toBeVisible();
    }
  });

  test("login link redirects only within the site", async ({ page }) => {
    await page.goto("/login?next=https://evil.example");
    await expect(page.locator('input[name="next"]')).toHaveValue("/dashboard");
  });

  test("guests see a sign-in button and a sign-in prompt in settings", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByRole("link", { name: "Tạo tài khoản" })).toBeVisible();
    await page
      .getByRole("banner")
      .getByRole("link", { name: /Đăng nhập/ })
      .click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("sign-up form explains what is wrong, in Vietnamese", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/signup");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel("Mật khẩu", { exact: true }).fill("123");
    await page.getByLabel("Nhập lại mật khẩu").fill("456");
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();
    await expect(page.getByText("Email chưa đúng định dạng.")).toBeVisible();
    await expect(page.getByText("Mật khẩu cần ít nhất 8 ký tự.")).toBeVisible();
    await expect(page.getByText("Hai mật khẩu chưa khớp nhau.")).toBeVisible();
    // What was typed is kept, except passwords.
    await expect(page.getByLabel("Email")).toHaveValue("not-an-email");
    await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
    expect(errors).toEqual([]);
  });

  test("login shows a friendly message when the account service is unreachable", async ({ page }) => {
    // The e2e build points at a Supabase address where nothing is listening.
    await page.goto("/login");
    await page.getByLabel("Email").fill("learner@example.com");
    await page.getByLabel("Mật khẩu").fill("correct horse battery");
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page.getByText(/Đã có lỗi xảy ra/)).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("forgot-password and expired links are handled", async ({ page }) => {
    await page.goto("/auth/confirm?token_hash=bad&type=recovery");
    await expect(page).toHaveURL(/\/login\?error=link_invalid$/);
    await expect(page.getByText(/Liên kết đã hết hạn/)).toBeVisible();
  });
});
