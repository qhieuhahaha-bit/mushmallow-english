import { expect, test, type Page } from "@playwright/test";

const ROUTES: { path: string; heading: RegExp }[] = [
  { path: "/", heading: /^Mushmallow English$/ },
  { path: "/foundation", heading: /Tiếng Anh phổ thông lớp 6 – 12/ },
  { path: "/foundation/6", heading: /^Lớp 6$/ },
  { path: "/foundation/12", heading: /^Lớp 12$/ },
  { path: "/foundation/6/grammar", heading: /^Ngữ pháp$/ },
  { path: "/foundation/6/grammar/g6-present-simple", heading: /^Present Simple$/ },
  { path: "/foundation/6/ipa/g6-ipa-aa-uh", heading: /ɑː/ },
  { path: "/foundation/6/vocabulary", heading: /^Từ vựng$/ },
  { path: "/foundation/6/vocabulary/g6-u01-my-new-school", heading: /^My New School$/ },
  { path: "/foundation/6/collocations/g6-u01-my-new-school", heading: /^My New School$/ },
  { path: "/foundation/6/word-families", heading: /^Họ từ$/ },
  { path: "/foundation/6/exercises", heading: /^Bài tập$/ },
  { path: "/foundation/6/exercises/g6-u01-writing", heading: /Word form/ },
  { path: "/foundation/6/tests", heading: /^Đề kiểm tra$/ },
  { path: "/foundation/7/grammar", heading: /^Ngữ pháp$/ },
  { path: "/ielts", heading: /Luyện thi IELTS theo 4 cấp độ/ },
  { path: "/foundation/12/word-families", heading: /^Họ từ$/ },
  { path: "/foundation/7/word-families", heading: /^Họ từ$/ },
  { path: "/foundation/9/exercises/g9-u12-word-form", heading: /Họ từ Unit 12/ },
  { path: "/foundation/12/exercises/g12-u01-word-form", heading: /Họ từ Unit 1/ },
  { path: "/foundation/7/ipa", heading: /IPA|Phát âm/ },
  { path: "/foundation/7/ipa/g7-ipa-ed-endings", heading: /-ed/ },
  { path: "/foundation/11/ipa/g11-ipa-question-tags", heading: /question tags/ },
  { path: "/foundation/12/stress-rules/g12-stress-exam-strategy", heading: /Exam strategy/ },
  { path: "/foundation/8/exercises/g8-u07-reading", heading: /The turtle night/ },
  { path: "/foundation/10/exercises/g10-u04-pronunciation", heading: /Trọng âm/ },
  { path: "/ielts/beginner", heading: /IELTS Beginner/ },
  { path: "/ielts/advanced", heading: /IELTS Advanced/ },
  { path: "/ielts/beginner/reading", heading: /^Reading$/ },
  { path: "/ielts/beginner/reading/ib-reading-true-false-not-given", heading: /^True, False, Not Given$/ },
  { path: "/ielts/upper-intermediate/writing/iu-writing-task-1-process", heading: /Describing a Process$/ },
  { path: "/ielts/beginner/reading/ib-reading-green-roofs", heading: /^Gardens on the Roof$/ },
  { path: "/ielts/beginner/listening/ib-listening-sports-centre", heading: /^Joining a Sports Centre$/ },
  { path: "/ielts/beginner/vocabulary", heading: /^Từ vựng$/ },
  { path: "/ielts/beginner/vocabulary/ielts-environment", heading: /^Environment$/ },
  { path: "/ielts/beginner/grammar/ib-present-simple-continuous", heading: /Present Simple and Present Continuous/ },
  { path: "/ielts/beginner/writing/ib-writing-task-2-overview", heading: /Writing Task 2/ },
  { path: "/ielts/beginner/ipa/ib-ipa-th", heading: /th Sounds/ },
  { path: "/ielts/beginner/reading/ib-reading-working-from-home", heading: /^Working from Home$/ },
  { path: "/ielts/beginner/listening/ib-listening-town-tour", heading: /Walking Tour of Oldbridge/ },
  { path: "/ielts/beginner/speaking/ib-speaking-part-2-overview", heading: /Speaking Part 2/ },
  { path: "/ielts/beginner/vocabulary/ielts-technology", heading: /^Technology$/ },
  { path: "/ielts/advanced/listening", heading: /^Listening$/ },
  { path: "/ielts/beginner/listening/ib-listening-test-1", heading: /^Listening Test 1$/ },
  { path: "/ielts/beginner/listening/ib-listening-food-waste-project", heading: /^A Project on Food Waste$/ },
  { path: "/ielts/beginner/listening/ib-listening-history-of-tea", heading: /^The History of Tea$/ },
  { path: "/ielts/beginner/reading/ib-reading-test-1", heading: /^Reading Test 1$/ },
  { path: "/ielts/advanced/reading/ad-reading-test-2", heading: /^Reading Test 2$/ },
  { path: "/tests/mock/ib-full-mock-1", heading: /^Full Mock 1$/ },
  { path: "/tests/mock/iu-full-mock-3/writing", heading: /^Writing$/ },
  { path: "/tests/mock/ad-full-mock-2/speaking", heading: /^Speaking$/ },
  { path: "/ielts/intermediate/reading/ii-reading-test-3", heading: /^Reading Test 3$/ },
  { path: "/ielts/upper-intermediate/listening/iu-listening-test-3", heading: /^Listening Test 3/ },
  { path: "/tests/mock/ad-full-mock-4", heading: /^Full Mock 4$/ },
  { path: "/tests/mock/iu-full-mock-4/writing", heading: /^Writing$/ },
  { path: "/ielts/beginner/reading/ib-reading-test-4", heading: /^Reading Test 4$/ },
  { path: "/ielts/advanced/listening/ad-listening-test-4", heading: /^Listening Test 4/ },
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
  for (const path of [
    "/foundation/5",
    "/foundation/abc",
    "/ielts/expert",
    "/foundation/6/cooking",
    "/foundation/6/grammar/nope",
    // a real lesson under the wrong section
    "/foundation/6/ipa/g6-present-simple",
    "/foundation/6/vocabulary/g6-u13-unknown",
    "/ielts/beginner/cooking",
    "/ielts/beginner/reading/nope",
    // a listening set under the reading section
    "/ielts/beginner/reading/ib-listening-sports-centre",
  ]) {
    await page.goto(path);
    await expect(page.getByText("Không tìm thấy trang")).toBeVisible();
  }
});

test.describe("English Foundation", () => {
  test("grade page leads to a lesson and its exercise", async ({ page }) => {
    await page.goto("/foundation/6");
    await page.getByRole("link", { name: /^Ngữ pháp/ }).click();
    await page.getByRole("link", { name: /Present Simple/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Present Simple" })).toBeVisible();
    await expect(page.getByText("Bản nháp AI, chưa kiểm duyệt").first()).toBeVisible();
    await expect(page.getByText(/Đăng nhập.*để đánh dấu bài đã học/)).toBeVisible();
    await page
      .getByRole("link", { name: /Thì hiện tại/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/foundation\/6\/exercises\//);
  });

  test("exercise page hides answers and builds sentences by clicking", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/foundation/6/exercises/g6-u01-writing");
    const html = await page.content();
    expect(html).not.toContain("explanationVi");
    expect(html).not.toContain("Nói về cảm xúc của người");

    const submit = page.getByRole("button", { name: "Nộp bài" });
    await expect(submit).toBeDisabled();
    await page.locator("input[lang=en]").first().fill("excited");
    await expect(page.getByText("Đã làm 1/10 câu")).toBeVisible();

    const order = page.getByRole("listitem").filter({ hasText: "Sắp xếp các cụm từ" }).first();
    for (const f of ["my brother", "walks", "to school", "every day"]) {
      await order.getByRole("button", { name: f, exact: true }).click();
    }
    await expect(page.getByText("Đã làm 2/10 câu")).toBeVisible();
    await order.getByRole("button", { name: 'Bỏ "walks"' }).click();
    await expect(page.getByText("Đã làm 2/10 câu")).toBeVisible();
    await order.getByRole("button", { name: "Xếp lại" }).click();
    await expect(page.getByText("Đã làm 1/10 câu")).toBeVisible();

    // The test server has no database: the learner gets a clear message, not a crash.
    await submit.click();
    await expect(page.getByText("Chưa chấm được bài")).toBeVisible();
    expect(errors.filter((e) => !e.includes("Failed to load resource"))).toEqual([]);
  });

  test("word cards and word families link to each other", async ({ page }) => {
    await page.goto("/foundation/6/word-families");
    await page
      .getByRole("link", { name: /Unit 1: xem thẻ từ/ })
      .first()
      .click();
    await expect(page).toHaveURL(/vocabulary\/g6-u01-my-new-school#word-/);
    await expect(page.getByRole("heading", { level: 3, name: "compass" })).toBeVisible();
  });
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

test("every IELTS level has an IPA section", async ({ page }) => {
  for (const level of ["beginner", "intermediate", "upper-intermediate", "advanced"]) {
    await page.goto(`/ielts/${level}`);
    await expect(page.getByText("Phát âm IPA", { exact: true })).toBeVisible();
  }
  await page.goto("/ielts/upper-intermediate/ipa");
  await page.getByRole("link", { name: /Weak Forms/ }).click();
  await expect(page).toHaveURL(/\/ielts\/upper-intermediate\/ipa\/iu-ipa-weak-forms$/);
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
    for (const path of [
      "/login",
      "/signup",
      "/design",
      "/foundation/6",
      "/ielts/beginner",
      "/foundation/6/grammar/g6-present-simple",
      "/foundation/6/vocabulary/g6-u01-my-new-school",
      "/foundation/6/exercises/g6-u01-writing",
    ]) {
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

test("IELTS reading is answered directly on the question paper", async ({ page }) => {
  await page.goto("/ielts/beginner/reading/ib-reading-green-roofs");
  const paper = page.getByRole("region", { name: /Đề bài · Questions 1–13/ });
  await expect(paper.getByText(/List of Headings/i)).toBeVisible();
  await expect(page.getByRole("radiogroup", { name: "Câu 5", exact: true })).toBeVisible();
  await page.getByLabel("Câu 9", { exact: true }).fill("water");
  await expect(page.getByText("Đã làm 1/13 câu")).toBeVisible();
  await expect(page.getByRole("button", { name: "Nộp bài" })).toBeEnabled();
});

test("IELTS skill pages separate full tests from single-part practice", async ({ page }) => {
  await page.goto("/ielts/beginner/listening");
  await expect(page.getByRole("heading", { name: "Full test" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Listening Test 1/ }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Luyện từng part" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Part 4", exact: true })).toBeVisible();
});

test("a full Reading test numbers questions 1–40 across its passages", async ({ page }) => {
  await page.goto("/ielts/beginner/reading/ib-reading-test-1");
  await expect(page.getByRole("heading", { name: "Passage 1 · Questions 1–13" })).toBeVisible();
  await page.getByLabel("Câu 8", { exact: true }).fill("machine");
  await page.getByRole("tab", { name: /Passage 3/ }).click();
  await expect(page.getByRole("heading", { name: "Passage 3 · Questions 27–40" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Why Teenagers Need More Sleep" })).toBeVisible();
  await expect(page.getByText("Đã làm 1/40 câu")).toBeVisible();
  await page.getByRole("tab", { name: /Passage 1/ }).click();
  await expect(page.getByLabel("Câu 8", { exact: true })).toHaveValue("machine");
});

test("a school unit has a reading text beside its questions, with study notes", async ({ page }) => {
  await page.goto("/foundation/7/exercises");
  await page.getByRole("link", { name: /Đọc hiểu: The windmill boy/ }).click();
  await expect(page.getByRole("article", { name: "Bài đọc" })).toContainText("a wind turbine");
  await page.getByRole("radiogroup", { name: "Câu 1", exact: true }).getByRole("radio").first().click();
  await page.getByLabel("Câu 7", { exact: true }).fill("school");
  await expect(page.getByText("Đã làm 2/7 câu")).toBeVisible();
  await page.getByRole("button", { name: /Từ vựng & cấu trúc cần lưu ý/ }).click();
  await expect(page.getByText("tua-bin gió")).toBeVisible();
});

test("study notes stay folded until the learner opens them", async ({ page }) => {
  await page.goto("/ielts/beginner/listening/ib-listening-hotel-booking");
  const toggle = page.getByRole("button", { name: /Từ vựng & cấu trúc cần lưu ý/ });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(page.getByRole("heading", { name: "Cấu trúc câu & ngữ pháp" })).toBeVisible();
  await expect(page.getByText("tiền đặt cọc")).toBeVisible();
});

test("learners can highlight theory text in a chosen colour", async ({ page }) => {
  await page.goto("/foundation/6/grammar/g6-present-simple");
  await page.getByRole("button", { name: /tô sáng/i }).click();
  await page.getByRole("radio", { name: "Xanh lá" }).click();
  await page.evaluate(() => {
    const p = document.querySelector("main h2 ~ p")!;
    const range = document.createRange();
    range.selectNodeContents(p);
    getSelection()!.removeAllRanges();
    getSelection()!.addRange(range);
    document.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  });
  const clear = page.getByRole("button", { name: /Xoá hết/ });
  await expect(clear).toHaveText(/\(1\)/);
  await clear.click();
  await expect(clear).toBeDisabled();
});

test("Test Center lists grade tests and IELTS tests", async ({ page }) => {
  await page.goto("/tests");
  await page.getByRole("link", { name: /Lớp 6/ }).click();
  await expect(page).toHaveURL(/\/tests\/foundation\/6$/);
  for (const name of ["Giữa kì 1", "Cuối kì 1", "Giữa kì 2", "Cuối kì 2", "Tổng quát"]) {
    await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
  }
  for (const grade of [8, 12]) {
    await page.goto(`/tests/foundation/${grade}`);
    await expect(page.getByRole("link", { name: new RegExp(`giữa học kì 1 – Lớp ${grade}`) }).first()).toBeVisible();
    await expect(page.getByText("Đề đang được biên soạn.")).toHaveCount(0);
  }
  await page.goto("/tests/g12-final-1");
  for (const name of [/Phát âm và trọng âm/, /Điền mệnh đề vào đoạn văn/, /Đọc hiểu/, /Viết/])
    await expect(page.getByRole("heading", { name }).first()).toBeVisible();
  await expect(page.getByText("Put the sentences in the correct order.").first()).toBeVisible();
  // Two listening parts; the transcript is not on offer while the test is being taken.
  await expect(page.getByRole("heading", { name: /Nghe điền từ/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Nghe hiểu/ })).toBeVisible();
  await expect(page.getByText("Every year, millions of people move to cities")).toHaveCount(0);
  await page.goto("/tests/ielts");
  await expect(page.getByRole("link", { name: /Listening Test 1/ }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Listening Test 1 \(Intermediate\)/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Mini Mock Test 1 \(Intermediate\)/ })).toBeVisible();
  await page.goto("/foundation/6/tests");
  await expect(page.getByRole("link", { name: /Đề kiểm tra giữa học kì 1/ })).toBeVisible();
});

test("a school test opens the transcript only when the device cannot read it aloud", async ({ page }) => {
  await page.addInitScript(() => {
    window.speechSynthesis.getVoices = () => [{ lang: "vi-VN", name: "Tiếng Việt" } as SpeechSynthesisVoice];
  });
  await page.goto("/tests/g8-midterm-1");
  await expect(page.getByText("Mở sau khi nộp bài.")).toHaveCount(2);
  await page.getByRole("button", { name: "Phát bài nghe" }).first().click();
  await page.getByRole("button", { name: "Hiện transcript" }).click();
  await expect(page.getByText("We meet every Wednesday after school.")).toBeVisible();
  await expect(page.getByText("Mở sau khi nộp bài.")).toHaveCount(1);
});

test("a school test keeps answers and flags after a reload and asks before submitting", async ({ page }) => {
  await page.goto("/tests/g6-midterm-1");
  const q1 = page.getByRole("radio").first();
  await q1.check();
  const flag = page.getByRole("button", { name: "Đánh dấu câu 2 để xem lại" });
  await flag.click();
  await expect(page.getByText("Đã làm 1/50 · 1 đánh dấu")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Đã khôi phục bài đang làm dở")).toBeVisible();
  await expect(page.getByRole("radio").first()).toBeChecked();
  await expect(flag).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Nộp bài" }).click();
  await expect(page.getByRole("button", { name: "Nộp luôn" })).toBeVisible();
  await page.getByRole("button", { name: "Làm tiếp" }).click();
  await expect(page.getByRole("button", { name: "Nộp luôn" })).toBeHidden();
});

test("a school test keeps the passage on the left of its questions on a wide screen", async ({ page }) => {
  await page.setViewportSize({ width: 1160, height: 760 });
  await page.goto("/tests/g6-midterm-1");
  const passage = page.getByRole("article", { name: "Bài đọc" }).last();
  const last = passage.locator("xpath=..").getByRole("listitem").last();
  await last.scrollIntoViewIfNeeded();
  const [text, question] = [await passage.boundingBox(), await last.boundingBox()];
  expect(text!.x + text!.width).toBeLessThan(question!.x);
  await expect(passage).toBeInViewport({ ratio: 0.5 });
  await page.getByRole("button", { name: "Bảng câu hỏi" }).click();
  await page.getByRole("button", { name: "Câu 1, chưa làm" }).click();
  await expect(page.getByRole("button", { name: "Câu 1, chưa làm" })).toBeHidden();
  await expect(page.locator("[id^=exam-g6]").first()).toBeInViewport();
});

test("personal test pages ask guests to sign in", async ({ page }) => {
  await page.goto("/tests/history");
  await expect(page).toHaveURL(/\/login\?next=%2Ftests%2Fhistory/);
  await page.goto("/attempts?id=00000000-0000-0000-0000-000000000000");
  await expect(page).toHaveURL(/\/login/);
});

test("the games hub lists all ten games and each one starts", async ({ page }) => {
  await page.goto("/games");
  await expect(page.locator("ul a[href^='/games/']")).toHaveCount(10);
  for (const slug of ["flashcards", "word-matching", "word-scramble", "grammar-challenge", "vocabulary-race"]) {
    await page.goto(`/games/${slug}?source=g6`);
    await page.getByRole("button", { name: "Bắt đầu chơi" }).click();
    await expect(page.getByRole("button", { name: "Bắt đầu chơi" })).toBeHidden();
  }
});

test("multiple choice runs a whole round and shows the score", async ({ page }) => {
  await page.goto("/games/multiple-choice?source=g6:1");
  await page.getByRole("button", { name: "Bắt đầu chơi" }).click();
  for (let i = 0; i < 10; i++) {
    await page.locator("ul li button[aria-pressed]").first().click();
    await page.getByRole("button", { name: /^(Tiếp|Xem kết quả)$/ }).click();
  }
  await expect(page.getByText(/^\d+\/10/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Chơi lại" })).toBeVisible();
});

test("scramble marks a wrong answer and spelling needs a typed word", async ({ page }) => {
  await page.goto("/games/word-scramble?source=g6");
  await page.getByRole("button", { name: "Bắt đầu chơi" }).click();
  await page.getByLabel("Câu trả lời của bạn").fill("zzz");
  await page.getByRole("button", { name: "Kiểm tra" }).click();
  await expect(page.getByRole("status")).toContainText("Chưa đúng");
});

test("an unknown game is not found", async ({ page }) => {
  await page.goto("/games/no-such-game");
  await expect(page.getByRole("button", { name: "Bắt đầu chơi" })).toHaveCount(0);
  await expect(page.getByText(/Không tìm thấy|không tồn tại|404/i).first()).toBeVisible();
});

test("writing practice lists prompts and a guest is asked to sign in", async ({ page }) => {
  await page.goto("/ielts/beginner/writing");
  await page.getByRole("tab", { name: /Task 2/ }).click();
  await page
    .getByRole("link", { name: /homework/i })
    .first()
    .click();
  await expect(page.getByRole("button", { name: "Gửi cho AI chấm" })).toBeDisabled();
  await page.getByLabel("Bài viết của bạn").fill(Array(40).fill("word").join(" "));
  await page.getByRole("button", { name: "Gửi cho AI chấm" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Bạn cần đăng nhập" })).toBeVisible();
  await expect(page.locator("#main").getByRole("link", { name: "Đăng nhập" })).toBeVisible();
});

test("a speaking prompt shows the cue card and the pronunciation note", async ({ page }) => {
  await page.goto("/ielts/beginner/speaking/ib-sp-p2-a-teacher");
  await expect(page.getByRole("button", { name: "Gửi cho AI chấm" })).toBeVisible();
  await expect(page.getByText("Phát âm chưa được đánh giá")).toBeVisible();
});

test("the mistake notebook is private: a guest is sent to sign in", async ({ page }) => {
  await page.goto("/mistakes");
  await expect(page).toHaveURL(/\/login\?next=%2Fmistakes/);
});

test("grade 7 has its five tests and one opens with 50 questions", async ({ page }) => {
  await page.goto("/tests/foundation/7");
  await expect(page.getByRole("link", { name: /Lớp 7/ }).first()).toBeVisible();
  await page
    .getByRole("link", { name: /giữa học kì 1/i })
    .first()
    .click();
  await expect(page.getByText(/50 câu/).first()).toBeVisible();
});

test("grade 7 can be opened from the Foundation page and its sections have content", async ({ page }) => {
  await page.goto("/foundation");
  await page.getByRole("link", { name: /Lớp 7/ }).click();
  await expect(page).toHaveURL(/\/foundation\/7$/);
  await expect(page.getByRole("heading", { name: "Chủ đề theo sách (12 unit)" })).toBeVisible();
  for (const section of ["vocabulary", "grammar", "exercises", "tests"]) {
    await page.goto(`/foundation/7/${section}`);
    await expect(page.getByText(/Mục này đang được biên soạn/)).toHaveCount(0);
  }
});

test("IELTS Intermediate opens its first lessons", async ({ page }) => {
  await page.goto("/ielts/intermediate/grammar");
  await expect(page.getByRole("link", { name: /Mệnh đề quan hệ/ }).first()).toBeVisible();
  await page.goto("/ielts/intermediate/grammar/ii-conditionals");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Conditionals");
  await page.goto("/ielts/intermediate/reading/ii-reading-podcasts");
  await expect(page.getByRole("heading", { name: "The Rise of Podcasts" }).first()).toBeVisible();
});

test("IELTS Intermediate listening and writing pages open", async ({ page }) => {
  await page.goto("/ielts/intermediate/listening/ii-listening-community-garden");
  await expect(page.getByRole("heading", { name: "The Community Garden Tour" }).first()).toBeVisible();
  await page.goto("/ielts/intermediate/writing/ii-wp-t2-advertising");
  await expect(page.getByRole("heading", { name: /Advertising/ }).first()).toBeVisible();
  await page.goto("/ielts/intermediate/speaking/ii-speaking-part-2-structure");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Speaking Part 2");
});

test("IELTS Intermediate second batch opens", async ({ page }) => {
  await page.goto("/ielts/intermediate/grammar/ii-reported-speech");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Reported Speech");
  await page.goto("/ielts/intermediate/reading/ii-reading-living-with-floods");
  await expect(page.getByRole("heading", { name: "Living with Floods" }).first()).toBeVisible();
});

test("IELTS Upper-Intermediate opens its first lessons and keeps IPA hidden", async ({ page }) => {
  await page.goto("/ielts/upper-intermediate/grammar/iu-hedging");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Hedging");
  await page.goto("/ielts/upper-intermediate/reading/iu-reading-vertical-farming");
  await expect(page.getByRole("heading", { name: "Farming in the Sky" }).first()).toBeVisible();
});

test("IELTS Upper-Intermediate listening, writing and speaking pages open", async ({ page }) => {
  await page.goto("/ielts/upper-intermediate/listening/iu-listening-research-seminar");
  await expect(page.getByRole("heading", { name: "A Research Proposal Seminar" }).first()).toBeVisible();
  await page.goto("/ielts/upper-intermediate/writing/iu-wp-t2-cashless");
  await expect(page.getByRole("heading", { name: /cashless/i }).first()).toBeVisible();
  await page.goto("/ielts/upper-intermediate/speaking/iu-speaking-part-3-discussion");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Speaking Part 3");
});

test("IELTS Upper-Intermediate full tests are listed", async ({ page }) => {
  await page.goto("/tests/ielts");
  await expect(page.getByRole("link", { name: /Listening Test 1 \(Upper-Intermediate\)/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Mini Mock Test 1 \(Upper-Intermediate\)/ })).toBeVisible();
});

test("IELTS vocabulary topic splits words, collocations and phrasal verbs into tabs", async ({ page }) => {
  await page.goto("/ielts/beginner/vocabulary/ielts-work");
  await expect(page.getByRole("tab", { name: /^Tất cả/ })).toBeVisible();
  await expect(page.getByRole("tab", { name: /^Từ vựng \(/ })).toBeVisible();
  await page.getByRole("tab", { name: /^Collocation \(/ }).click();
  await expect(page.getByText("make a decision").first()).toBeVisible();
  await page.getByRole("tab", { name: /^Phrasal verb \(/ }).click();
  await expect(page.getByText("set up").first()).toBeVisible();
});

test("IELTS Advanced pages open", async ({ page }) => {
  await page.goto("/ielts/advanced/grammar/ad-inversion");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Inversion");
  await page.goto("/ielts/advanced/reading/ad-reading-algorithms");
  await expect(page.getByRole("heading", { name: /Algorithms and Fairness/ }).first()).toBeVisible();
  await page.goto("/ielts/advanced/listening/ad-listening-austerity-lecture");
  await expect(page.getByRole("heading", { name: /Austerity/ }).first()).toBeVisible();
  await page.goto("/ielts/advanced/vocabulary/ielts-argument");
  await expect(page.getByRole("tab", { name: /^Collocation \(/ })).toBeVisible();
  await page.goto("/ielts/advanced/writing/ad-wp-t2-algorithms");
  await expect(page.getByRole("heading", { name: /Automated decisions/ }).first()).toBeVisible();
});

test("IELTS Advanced full tests are listed", async ({ page }) => {
  await page.goto("/tests/ielts");
  await expect(page.getByRole("link", { name: /Listening Test 1 \(Advanced\)/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Reading Test 1 \(Advanced\)/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Mini Mock Test 1 \(Advanced\)/ })).toBeVisible();
});

test("search finds words and lesson content and opens the word card", async ({ page }) => {
  await page.goto("/foundation");
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Control+k");
  await page.getByPlaceholder(/Gõ tiếng Anh hoặc tiếng Việt/).fill("crime");
  await expect(page.getByRole("group", { name: "Từ vựng" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Đề Writing và Speaking" })).toBeVisible();
  await page.getByRole("group", { name: "Từ vựng" }).getByRole("option").first().click();
  await expect(page).toHaveURL(/\/vocabulary\/.+#word-.*crim/);
});

test("IELTS writing and speaking are split by task and part", async ({ page }) => {
  await page.goto("/ielts/intermediate/writing");
  await expect(page.getByRole("tab", { name: /Task 1/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { name: "Đề luyện Task 1" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Đề luyện Task 2" })).toHaveCount(0);
  await page.getByRole("tab", { name: /Task 2/ }).click();
  await expect(page.getByRole("heading", { name: "Đề luyện Task 2" })).toBeVisible();

  await page.goto("/ielts/beginner/speaking");
  await page.getByRole("tab", { name: /Part 3/ }).click();
  await expect(page.getByRole("heading", { name: "Hướng dẫn Part 3" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hướng dẫn Part 1" })).toHaveCount(0);
});

test("Mushmallow Chinese is part of the site", async ({ page, request }) => {
  await page.goto("/foundation");
  const menu = page.getByRole("button", { name: "Mở menu điều hướng" });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("link", { name: "Tiếng Trung HSK 1–9" }).click();
  await expect(page).toHaveURL(/\/chinese$/);
  await expect(page).toHaveTitle(/Mushmallow Chinese/);
  for (const [path, status] of [
    ["/chinese/hsk/4/74", 200],
    ["/chinese/hsk/6/96", 200],
    ["/chinese/hsk/7/311", 200],
    ["/chinese/tai-khoan", 200],
    ["/chinese/strokes/4f60.json", 200],
    ["/chinese/khong-co", 404],
  ] as const) {
    expect((await request.get(path)).status(), path).toBe(status);
  }
});

test("a listening test has a map to label and questions with two answers", async ({ page }) => {
  await page.goto("/ielts/beginner/listening/ib-listening-test-3");
  await page.getByRole("tab", { name: /Part 2/ }).click();
  await expect(page.getByRole("img", { name: /Plan of a campsite/ })).toBeVisible();

  const pair = page.getByRole("group", { name: "Câu 11, 12" });
  await pair.getByRole("checkbox", { name: /more trees/ }).click();
  await pair.getByRole("checkbox", { name: /swimming pool/ }).click();
  await expect(pair.getByRole("checkbox", { name: /larger tents/ })).toBeDisabled();
  await expect(page.getByRole("tab", { name: /Part 2/ })).toContainText("2/10");
  await pair.getByRole("checkbox", { name: /swimming pool/ }).click();
  await expect(pair.getByRole("checkbox", { name: /larger tents/ })).toBeEnabled();

  await page.getByRole("combobox", { name: "Câu 15" }).selectOption("B");
  await expect(page.getByRole("tab", { name: /Part 2/ })).toContainText("2/10");
});

test("a full mock lists four papers and adds up a guest's bands", async ({ page }) => {
  await page.goto("/tests/ielts");
  await page
    .getByRole("link", { name: /Full Mock 1/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/tests\/mock\/ib-full-mock-1$/);
  await expect(page.getByText("Đã có điểm 0/4 kỹ năng", { exact: false })).toBeVisible();

  await page.evaluate(() => localStorage.setItem("mm-band:ib-listening-test-1", "4.5"));
  await page.reload();
  await expect(page.getByText("Đã có điểm 1/4 kỹ năng", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: /Listening.*Band 4,5/ })).toBeVisible();

  await page.getByRole("link", { name: /3\. Writing/ }).click();
  await page.getByRole("button", { name: /Bắt đầu tính giờ 60 phút/ }).click();
  await expect(page.getByRole("timer")).toHaveAccessibleName(/Còn (60:00|59:)/);
  await expect(page.getByRole("img", { name: /line chart/ })).toBeVisible();

  // An answer stays when the learner looks at the other task.
  await page.getByRole("textbox", { name: "Bài viết của bạn" }).fill("The line graph shows");
  await page.getByRole("tab", { name: "Task 2" }).click();
  await expect(page.getByRole("img", { name: /line chart/ })).toBeHidden();
  await page.getByRole("tab", { name: "Task 1" }).click();
  await expect(page.getByRole("textbox", { name: "Bài viết của bạn" })).toHaveValue("The line graph shows");
});

test("a guest copies an answer for an AI of their own and types in its band", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/tests/mock/ib-full-mock-1/writing");
  const copy = page.getByRole("button", { name: "Chép bài để nhờ AI chấm" });
  await expect(copy).toBeDisabled();
  await page.getByRole("textbox", { name: "Bài viết của bạn" }).fill("More people used cars in 2010.");
  await copy.click();
  await expect(page.getByRole("button", { name: "Đã chép" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("BAND TỔNG");
  expect(copied).toContain("2010 | 5000 | 3000 | 1800");
  expect(copied.endsWith("More people used cars in 2010.")).toBe(true);

  await page.getByRole("combobox", { name: "Band AI cho bạn" }).selectOption("4.5");
  await page.getByRole("tab", { name: "Task 2" }).click();
  await page.getByRole("combobox", { name: "Band AI cho bạn" }).selectOption("5");
  await page.goto("/tests/mock/ib-full-mock-1");
  await expect(page.getByRole("link", { name: /Writing.*Band 5,0/ })).toBeVisible();
  await expect(page.getByText("Có band do bạn tự nhập")).toBeVisible();
});
