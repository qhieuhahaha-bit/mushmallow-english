import { join } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CopyForAi } from "@/components/ai/copy-for-ai";
import { axisTicks, PromptChart } from "@/components/ai/prompt-chart";
import { PromptStudio } from "@/components/ai/prompt-studio";
import { loadContentFiles } from "@/lib/content/load";
import { markingBrief } from "@/lib/content/marking-brief";
import { validateContent } from "@/lib/content/validate";
import { visualText } from "@/lib/content/visual-text";
import { overallOf, skillBands } from "@/lib/learning/mock-score";

vi.mock("@/lib/learning/ai-actions", () => ({ getWritingFeedback: vi.fn(), getSpeakingFeedback: vi.fn() }));
vi.mock("@/lib/learning/actions", () => ({ gradeTest: vi.fn() }));

const { bundle } = validateContent(loadContentFiles(join(process.cwd(), "content")).raw);
const mock = { listening: "l", reading: "r", writing: ["w1", "w2"], speaking: ["s1", "s2", "s3"] };

describe("full mocks", () => {
  it("gives each IELTS level three mocks that share no part", () => {
    for (const level of ["beginner", "intermediate", "upper-intermediate", "advanced"]) {
      const mocks = bundle.mocks.filter((m) => m.level === level);
      expect(mocks).toHaveLength(3);
      const parts = mocks.flatMap((m) => [m.listening, m.reading, ...m.writing, ...m.speaking]);
      expect(new Set(parts).size).toBe(21);
    }
  });

  it("rejects a mock whose parts are missing or from another level", () => {
    const m = bundle.mocks.find((x) => x.level === "beginner")!;
    const { path, ...data } = m;
    const others = [...bundle.tests, ...bundle.prompts].map(({ path: p, ...d }) => ({ path: p, data: d }));
    const { problems } = validateContent([...others, { path, data: { ...data, listening: "ad-listening-test-1", writing: [m.writing[1], m.writing[1]] } }]);
    expect(problems.filter((p) => p.path === path).map((p) => p.where)).toEqual(["listening", "task1"]);
  });

  it("weights Writing Task 2 double and averages the four skills like IELTS", () => {
    const skills = skillBands(mock, { l: 6.5, r: 6.5, w1: 5, w2: 6, s1: 5, s2: 5, s3: 5 });
    expect(skills).toEqual({ listening: 6.5, reading: 6.5, writing: 5.5, speaking: 5 });
    expect(overallOf(skills)).toBe(6);
    expect(overallOf({ listening: 6.5, reading: 6.5, writing: 5, speaking: 7 })).toBe(6.5);
  });

  it("has no overall band while a part is missing", () => {
    const skills = skillBands(mock, { l: 6, r: 6, w2: 6, s1: 6, s2: 6 });
    expect(skills.writing).toBeNull();
    expect(skills.speaking).toBeNull();
    expect(overallOf(skills)).toBeNull();
  });
});

describe("Writing task 1 visuals", () => {
  it("draws round axis steps that reach the largest value", () => {
    expect(axisTicks(90)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(axisTicks(100)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(axisTicks(5000)).toEqual([0, 1000, 2000, 3000, 4000, 5000]);
  });

  it("shows every bar with its value", () => {
    render(<PromptChart data={{ type: "bar", caption: "Visitors", unit: "Thousands", headers: ["Place", "July", "May"], rows: [["Zoo", "60", "18"], ["Museum", "25", "32"]] }} />);
    expect(screen.getByRole("img", { name: "Visitors (bar chart)" })).toBeInTheDocument();
    for (const v of ["60", "18", "25", "32"]) expect(screen.getAllByText(v).length).toBeGreaterThan(0);
  });

  it("rejects pie charts that do not add up to 100", () => {
    const p = bundle.prompts.find((x) => x.visual?.type === "pie")!;
    const { path, ...data } = p;
    const broken = structuredClone(data);
    if (broken.visual?.type === "pie") broken.visual.rows[0][1] = "1";
    expect(validateContent([{ path, data: broken }]).problems).toHaveLength(1);
    expect(validateContent([{ path, data }]).problems).toHaveLength(0);
  });

  it("tells the marker what each kind of visual shows", () => {
    const text = (type: string) => visualText(bundle.prompts.find((p) => p.visual?.type === type)!.visual!);
    expect(text("line")).toMatch(/^Line chart: .+\nYear \|/);
    expect(text("process")).toMatch(/\n1\. /);
    expect(text("maps")).toMatch(/^Two maps/);
  });
});

describe("marking by an outside AI", () => {
  it("copies the question, its data and the criteria of the task", () => {
    const task1 = markingBrief(bundle.prompts.find((p) => p.visual?.type === "bar")!);
    expect(task1).toMatch(/Writing Task 1/);
    expect(task1).toMatch(/Task Achievement/);
    expect(task1).toMatch(/Bar chart:/);
    const part2 = markingBrief(bundle.prompts.find((p) => p.task === "part2")!);
    expect(part2).toMatch(/You should say:\n• /);
    expect(part2).toMatch(/không chấm phát âm/);
    expect(part2).not.toMatch(/Task Response/);
  });

  it("shows the text to copy by hand when the browser refuses", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.reject(new Error("no")) } });
    render(<CopyForAi slug="x" brief="BRIEF" answer="My answer" />);
    fireEvent.click(screen.getByRole("button", { name: "Chép bài để nhờ AI chấm" }));
    expect(await screen.findByLabelText(/không cho chép tự động/)).toHaveValue("BRIEF\nMy answer");
  });

  it("hides the site's own marking button while its AI is off", () => {
    const prompt = { slug: "x", skill: "writing", target: { min: 150, max: 200 }, brief: "B" } as const;
    const { rerender } = render(<PromptStudio prompt={prompt} loginHref="/login" aiEnabled={false} />);
    expect(screen.queryByRole("button", { name: "Gửi cho AI chấm" })).toBeNull();
    rerender(<PromptStudio prompt={prompt} loginHref="/login" aiEnabled />);
    expect(screen.getByRole("button", { name: "Gửi cho AI chấm" })).toBeInTheDocument();
  });
});
