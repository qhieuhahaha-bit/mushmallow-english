import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("server-only", () => ({}));

import { locateIssues, overallBand } from "@/lib/ai/feedback-schema";
import { AiError, callStructured } from "@/lib/ai/provider";

const issue = (quote: string) => ({
  quote,
  category: "grammar" as const,
  severity: "error" as const,
  explanationVi: "x",
  fix: "y",
});

describe("overallBand", () => {
  it("rounds the mean to the nearest half band", () => {
    expect(overallBand({ a: 4, b: 4.5, c: 4, d: 4 })).toBe(4);
    expect(overallBand({ a: 5, b: 5.5, c: 5.5 })).toBe(5.5);
    expect(overallBand({})).toBe(0);
  });
});

describe("locateIssues", () => {
  const text = "I goes to school.  She  like cats.";
  it("finds exact, case-insensitive and whitespace-tolerant quotes", () => {
    const r = locateIssues(text, [issue("I goes"), issue("she like"), issue("She like")]);
    expect(r.map((i) => text.slice(i.start, i.end))).toEqual(["I goes", "She  like"]);
  });
  it("drops quotes that are not in the text", () => {
    expect(locateIssues(text, [issue("they walks")])).toEqual([]);
  });
  it("keeps the first of two overlapping issues", () => {
    const r = locateIssues(text, [issue("I goes to"), issue("goes to school")]);
    expect(r).toHaveLength(1);
    expect(r[0].quote).toBe("I goes to");
  });
});

describe("callStructured", () => {
  const schema = z.object({ n: z.number() });
  const call = () => callStructured({ system: "s", user: "u", toolName: "t", toolDescription: "d", schema });
  const reply = (status: number, body: unknown) => vi.fn().mockResolvedValue(new Response(typeof body === "string" ? body : JSON.stringify(body), { status }));

  beforeEach(() => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    delete process.env.AI_PROVIDER;
    delete process.env.AI_MODEL;
  });
  afterEach(() => vi.unstubAllGlobals());

  it("returns the forced tool input and token usage", async () => {
    const f = reply(200, { model: "m", content: [{ type: "tool_use", name: "t", input: { n: 3 } }], usage: { input_tokens: 10, output_tokens: 5 } });
    vi.stubGlobal("fetch", f);
    const r = await call();
    expect(r.data).toEqual({ n: 3 });
    expect(r.usage).toEqual({ input: 10, output: 5 });
    const body = JSON.parse(f.mock.calls[0][1].body);
    expect(body.tool_choice).toEqual({ type: "tool", name: "t" });
    expect(body.model).toBe("claude-haiku-5-5");
  });

  it("fails without a key", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    await expect(call()).rejects.toMatchObject({ code: "not_configured" });
  });

  it.each([
    [401, "auth"],
    [429, "rate_limited"],
    [529, "overloaded"],
    [402, "credit"],
    [500, "unknown"],
  ])("maps HTTP %i to %s", async (status, code) => {
    vi.stubGlobal("fetch", reply(status, "x"));
    await expect(call()).rejects.toMatchObject({ code });
  });

  it("maps a timeout and bad output", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(Object.assign(new Error("t"), { name: "TimeoutError" })));
    await expect(call()).rejects.toBeInstanceOf(AiError);
    await expect(call()).rejects.toMatchObject({ code: "timeout" });
    vi.stubGlobal("fetch", reply(200, { content: [{ type: "tool_use", name: "t", input: { n: "no" } }] }));
    await expect(call()).rejects.toMatchObject({ code: "bad_output" });
  });
});
