import { expect, test, type Page } from "@playwright/test";

// A synthetic microphone, so recording runs for real without hardware.
test.use({ launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] } });

/** Stands in for the browser's recogniser, which needs a network service. */
async function stubRecognition(page: Page) {
  await page.addInitScript(() => {
    class Recognition {
      onresult: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        setTimeout(() => this.onresult?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: "I has a good teacher at my school" } }] }), 100);
      }
      stop() {
        setTimeout(() => this.onend?.(), 50);
      }
    }
    Object.assign(window, { webkitSpeechRecognition: Recognition, SpeechRecognition: Recognition });
    // No voices here: questions count as read at once.
    Object.defineProperty(window, "speechSynthesis", { value: undefined, configurable: true });
    delete (window as { speechSynthesis?: unknown }).speechSynthesis;
  });
}

test("a learner records, pauses, replays and records again", async ({ page, isMobile }) => {
  await stubRecognition(page);
  await page.goto("/ielts/beginner/speaking/ib-sp-p2-a-teacher");
  if (isMobile) await page.getByRole("button", { name: "Ghi âm rồi tự gõ lại" }).click();
  const box = page.getByLabel("Văn bản bài nói");
  await page.getByRole("button", { name: "Bắt đầu ghi âm" }).click();
  await expect(page.getByText("Đang ghi", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Thời lượng")).toContainText("0:01");
  await page.getByRole("button", { name: "Tạm dừng" }).click();
  await expect(page.getByText("Đang tạm dừng")).toBeVisible();
  await page.getByRole("button", { name: "Nói tiếp" }).click();
  await page.getByRole("button", { name: "Dừng", exact: true }).click();
  await expect(page.getByLabel("Nghe lại bản ghi")).toBeVisible();
  if (!isMobile) {
    // The learner's mistake is kept, not silently corrected.
    await expect(box).toHaveValue(/I has a good teacher/);
    await box.fill("changed");
    await page.getByRole("button", { name: "Lấy lại bản máy nghe được" }).click();
    await expect(box).toHaveValue(/I has a good teacher/);
  }
  await page.getByRole("button", { name: "Ghi lại" }).click();
  await expect(page.getByText("Đang ghi", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Đăng nhập để lưu và nhận phân tích" })).toBeVisible();
  await expect(page.getByText("Phân tích AI chưa được bật")).toBeVisible();
});

test("a blocked microphone is explained", async ({ page, isMobile }) => {
  await stubRecognition(page);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("", "NotAllowedError"));
  });
  await page.goto("/ielts/beginner/speaking/ib-sp-p1-food");
  if (isMobile) await page.getByRole("button", { name: "Ghi âm rồi tự gõ lại" }).click();
  await page.getByRole("button", { name: "Bắt đầu ghi âm" }).click();
  await expect(page.getByText("Trình duyệt đang chặn micro")).toBeVisible();
});

test("a guest goes through questions of the mock test and reviews the answers", async ({ page }) => {
  await stubRecognition(page);
  await page.goto("/speaking/mock");
  await page.getByRole("button", { name: "Bắt đầu thi thử" }).click();
  await expect(page.getByText(/^Câu 1\//)).toBeVisible();
  await page.getByRole("button", { name: "Xong câu này" }).click();
  await expect(page.getByText(/^Câu 2\//)).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Xong câu này" }).click();
  await expect(page.getByText(/^Câu 3\//)).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Dừng bài nói" }).click();
  await expect(page.getByRole("heading", { name: "Bạn đã nói xong" })).toBeVisible();
  await expect(page.getByLabel("Câu trả lời 2")).toHaveValue(/I has a good teacher/);
});

test("the AI examiner says it is unavailable instead of pretending", async ({ page }) => {
  await page.goto("/speaking/examiner");
  await expect(page.getByText("Giám khảo AI chưa được bật")).toBeVisible();
});

test("the demo is labelled and explains a highlight in seven parts", async ({ page }) => {
  await page.goto("/speaking/demo");
  await expect(page.getByText("Đây là ví dụ soạn sẵn, không phải AI đang chấm")).toBeVisible();
  await page.getByRole("button", { name: /^it give \(/ }).click();
  for (const part of ["Câu gốc", "Chỗ cần sửa", "Giải thích", "Câu đã sửa", "Cách nói tự nhiên hơn", "Phiên bản nâng cao", "Ví dụ khác"]) {
    await expect(page.locator("#issue-detail").getByText(part, { exact: true })).toBeVisible();
  }
  await page.getByRole("tab", { name: "Band 7.5" }).click();
  await expect(page.getByText(/I do, actually/)).toBeVisible();
});

test("speech endpoints refuse guests and wrong formats", async ({ request }) => {
  const guest = await request.post("/api/speaking/transcribe", { headers: { "content-type": "audio/webm" }, data: Buffer.from("x") });
  expect(guest.status()).toBe(401);
  const wrong = await request.post("/api/speaking/recordings", { headers: { "content-type": "text/html" }, data: "x" });
  expect(wrong.status()).toBe(415);
  const caps = await request.get("/api/speaking/capabilities");
  expect(caps.headers()["cache-control"]).toContain("no-store");
  expect(await caps.json()).toEqual({ signedIn: false, ai: false, stt: false });
});

test("the collocation library is searched and filtered", async ({ page }) => {
  await page.goto("/collocations");
  await page.getByLabel("Tìm trong thư viện collocation").fill("quyết định");
  await page.getByRole("link", { name: /decision/ }).first().click();
  await expect(page).toHaveURL(/\/collocations\/[a-z-]+\?q=/);
  await expect(page.getByLabel("Tìm trong nhóm này")).toHaveValue(/decision/);
  await expect(page.getByRole("heading", { level: 2, name: /decision/ }).first()).toBeVisible();
});

test("progress and speaking history are private", async ({ page }) => {
  for (const path of ["/progress", "/speaking/history"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login\?next=/);
  }
});
