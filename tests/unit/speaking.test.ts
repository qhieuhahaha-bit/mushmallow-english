import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { sentenceAt, turnsText, type StudioFeedback } from "@/lib/ai/speaking-schema";
import { lessonLink } from "@/lib/content/lesson-link";
import { loadSpeakingDemo } from "@/lib/content/samples";
import { promptQuestions } from "@/lib/content/validate";
import { collocationsOf, patternCounts } from "@/lib/content/collocations";
import { PATTERNS } from "@/lib/content/collocation-patterns";
import { assessPronunciation, speechConfigured, transcribe } from "@/lib/speaking/azure";
import { encodeWav, micProblem } from "@/lib/speaking/capture";
import { paperPrompts, speakingPrompts, toStudioPrompt } from "@/lib/speaking/content";
import { basicWords, LESSONS_FOR_ERROR, mergeMetrics, recurringErrors, speechMetrics } from "@/lib/speaking/core";
import { choosePrompts, examinerPaper, mockPaper } from "@/lib/speaking/paper";

const issue = (tag: string, quote = "it give") => ({ tag, quote, kind: "grammar", corrected: "it gives", start: 0, end: 1 });
const fb = (...tags: string[]) => ({ issues: tags.map((t) => issue(t)), vocabulary: [] }) as unknown as StudioFeedback;

describe("speech measurements", () => {
  it("counts pace, and pauses only when word times are known", () => {
    const words = [
      { startMs: 0, endMs: 400 },
      { startMs: 500, endMs: 900 },
      { startMs: 2900, endMs: 3300 },
    ];
    expect(speechMetrics("I like tea", 6, words)).toEqual({ words: 3, seconds: 6, wordsPerMinute: 30, longPauses: 1, longestPauseS: 2 });
    expect(speechMetrics("I like tea", 6).longPauses).toBeNull();
    expect(speechMetrics("I like tea", 2).wordsPerMinute).toBeNull();
  });
  it("leaves pauses unknown when one answer was not timed", () => {
    const m = mergeMetrics([speechMetrics("a b c d", 6, [{ startMs: 0, endMs: 1 }, { startMs: 2, endMs: 3 }]), speechMetrics("a b", 6)]);
    expect(m).toMatchObject({ words: 6, seconds: 12, wordsPerMinute: 30, longPauses: null });
    expect(mergeMetrics([])).toBeNull();
  });
});

describe("patterns across sessions", () => {
  it("reports an error only when it came back in another session", () => {
    const r = recurringErrors([
      { text: "", feedback: fb("tense", "tense", "articles") },
      { text: "", feedback: fb("tense") },
      { text: "", feedback: null },
    ]);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ tag: "tense", sessions: 2, count: 3 });
  });
  it("finds overused basic words", () => {
    const s = (text: string) => ({ text, feedback: null });
    expect(basicWords([s("good good good"), s("a good day")])).toEqual([{ word: "good", count: 4 }]);
    expect(basicWords([s("good good good good")])).toEqual([]);
  });
  it("points every error type to lessons that exist", () => {
    for (const slug of Object.values(LESSONS_FOR_ERROR).flat()) expect(lessonLink(slug), slug).not.toBeNull();
  });
});

describe("transcript helpers", () => {
  it("finds the sentence around a highlight", () => {
    const t = "I like it. It give me joy! Yes";
    const at = t.indexOf("give");
    expect(sentenceAt(t, at, at + 4)).toBe("It give me joy!");
    expect(sentenceAt(t, at, t.indexOf("!") + 1)).toBe("It give me joy!");
    expect(sentenceAt(t, 27, 30)).toBe("Yes");
  });
  it("joins only answered turns", () => {
    expect(turnsText([{ answer: " a " }, { answer: "" }, { answer: "b" }])).toBe("a\n\nb");
  });
  it("splits a prompt into its questions", () => {
    expect(promptQuestions("Do you like tea? Why? Tell me.")).toEqual(["Do you like tea?", "Why?"]);
  });
});

describe("demo", () => {
  it("is valid and every highlight is found in the text", () => {
    const d = loadSpeakingDemo();
    expect(d.feedback.issues).toHaveLength(6);
    for (const i of d.feedback.issues) expect(d.text.slice(i.start, i.end)).toBe(i.quote);
  });
});

describe("test papers", () => {
  const prompts = paperPrompts();
  it("gives every prompt questions and practice hints", () => {
    for (const p of speakingPrompts()) {
      const s = toStudioPrompt(p);
      expect(s.hints.length, p.slug).toBeGreaterThan(3);
      if (s.part !== 2) expect(s.questions.length, p.slug).toBeGreaterThan(0);
      else expect(s.cueCard.length, p.slug).toBeGreaterThan(2);
    }
  });
  it.each([0, 0.31, 0.62, 0.999])("covers all three parts (random %s)", (r) => {
    const chosen = choosePrompts(prompts, () => r);
    expect(chosen.part1[0].slug).not.toBe(chosen.part1[1].slug);
    const mock = mockPaper(chosen);
    expect(mock.every((s) => s.question)).toBe(true);
    expect([...new Set(mock.map((s) => s.part))]).toEqual([1, 2, 3]);
    expect(mock.filter((s) => s.prep > 0)).toHaveLength(1);
    const talk = examinerPaper(chosen);
    expect(talk[0].question).toBeTruthy();
    expect(talk.filter((s) => s.question === null)).toHaveLength(8);
  });
});

describe("collocation library", () => {
  it("fills each pattern", () => {
    const counts = patternCounts();
    for (const p of PATTERNS) expect(counts.get(p.pattern), p.slug).toBeGreaterThan(10);
    const items = collocationsOf(PATTERNS[3]);
    expect(new Set(items.map((i) => i.text)).size).toBe(items.length);
  });
});

describe("audio", () => {
  it("writes a 16-bit mono WAV", () => {
    const v = new DataView(encodeWav(new Float32Array([0, 1, -1]), 16000));
    expect(String.fromCharCode(...new Uint8Array(v.buffer, 0, 4))).toBe("RIFF");
    expect(v.getUint32(24, true)).toBe(16000);
    expect(v.getUint32(40, true)).toBe(6);
    expect(v.getInt16(46, true)).toBe(32767);
  });
  it("explains a blocked microphone", () => {
    expect(micProblem(new DOMException("", "NotAllowedError")).title).toContain("chặn micro");
  });
});

describe("speech service", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it("is off without a key and never calls out", async () => {
    vi.stubEnv("AZURE_SPEECH_KEY", "");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect(speechConfigured()).toBe(false);
    await expect(transcribe(new Blob(["x"]), "a.webm")).rejects.toMatchObject({ code: "not_configured" });
    await expect(assessPronunciation(new ArrayBuffer(4))).rejects.toMatchObject({ code: "not_configured" });
    expect(fetch).not.toHaveBeenCalled();
  });
  it("keeps the learner's words and their times", async () => {
    vi.stubEnv("AZURE_SPEECH_KEY", "test");
    vi.stubEnv("AZURE_SPEECH_REGION", "testregion");
    const fetch = vi.fn().mockResolvedValue(
      Response.json({
        durationMilliseconds: 2400,
        combinedPhrases: [{ text: "He go home." }],
        phrases: [{ words: [{ text: "He", offsetMilliseconds: 100, durationMilliseconds: 200 }] }],
      }),
    );
    vi.stubGlobal("fetch", fetch);
    expect(await transcribe(new Blob(["x"]), "a.webm")).toEqual({ text: "He go home.", seconds: 2, words: [{ text: "He", startMs: 100, endMs: 300 }] });
    fetch.mockResolvedValue(new Response("", { status: 401 }));
    await expect(transcribe(new Blob(["x"]), "a.webm")).rejects.toMatchObject({ code: "auth" });
  });
  it("gives no pronunciation score when nothing was heard", async () => {
    vi.stubEnv("AZURE_SPEECH_KEY", "test");
    vi.stubEnv("AZURE_SPEECH_REGION", "testregion");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ RecognitionStatus: "NoMatch" })));
    await expect(assessPronunciation(new ArrayBuffer(4))).rejects.toMatchObject({ code: "no_speech" });
  });
});
