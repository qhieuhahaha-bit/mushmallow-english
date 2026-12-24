import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("server-only", () => ({}));

import { locateIssues, overallBand, writingModelSchema } from "@/lib/ai/feedback-schema";
import { aiConfigured, AiError, callStructured, fitToSchema, shapeOnly } from "@/lib/ai/provider";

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
    delete process.env.GROQ_API_KEY;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete process.env.GROQ_API_KEY;
  });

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

  describe("with a Groq key only", () => {
    beforeEach(() => {
      delete process.env.ANTHROPIC_API_KEY;
      process.env.GROQ_API_KEY = "groq-key";
    });

    it("asks Groq for JSON held to the schema", async () => {
      const f = reply(200, { model: "openai/gpt-oss-120b", choices: [{ message: { content: '{"n":3}' } }], usage: { prompt_tokens: 7, completion_tokens: 2 } });
      vi.stubGlobal("fetch", f);
      expect(aiConfigured()).toBe(true);
      const r = await call();
      expect(r).toEqual({ data: { n: 3 }, model: "openai/gpt-oss-120b", usage: { input: 7, output: 2 } });
      expect(f.mock.calls[0][0]).toBe("https://api.groq.com/openai/v1/chat/completions");
      expect(f.mock.calls[0][1].headers.authorization).toBe("Bearer groq-key");
      const body = JSON.parse(f.mock.calls[0][1].body);
      expect(body.response_format.json_schema).toMatchObject({ name: "t", strict: true });
      expect(body.response_format.json_schema.schema.additionalProperties).toBe(false);
    });

    it.each([
      [429, "Rate limit reached on tokens per minute (TPM)", "rate_limited"],
      [429, "Rate limit reached on tokens per day (TPD)", "daily_limit"],
      [413, "Request too large", "rate_limited"],
      [400, '{"error":{"code":"json_validate_failed"}}', "bad_output"],
    ])("maps HTTP %i %s", async (status, body, code) => {
      vi.stubGlobal("fetch", reply(status, body));
      await expect(call()).rejects.toMatchObject({ code });
    });

    it("rejects an answer that is not JSON", async () => {
      vi.stubGlobal("fetch", reply(200, { choices: [{ message: { content: "sorry" } }] }));
      await expect(call()).rejects.toMatchObject({ code: "bad_output" });
    });
  });

  it("uses Claude when both keys are set, unless AI_PROVIDER says otherwise", async () => {
    process.env.GROQ_API_KEY = "groq-key";
    const f = vi.fn().mockImplementation(async () => new Response("x", { status: 500 }));
    vi.stubGlobal("fetch", f);
    await expect(call()).rejects.toBeInstanceOf(AiError);
    process.env.AI_PROVIDER = "groq";
    await expect(call()).rejects.toBeInstanceOf(AiError);
    expect(f.mock.calls.map((c) => new URL(c[0]).host)).toEqual(["api.anthropic.com", "api.groq.com"]);
  });
});

describe("fitting an answer to its schema", () => {
  const { $schema: _s, ...schema } = z.toJSONSchema(writingModelSchema) as Record<string, unknown>;
  void _s;

  it("sends the shape without limits, and says them in words", () => {
    const text = JSON.stringify(shapeOnly(schema));
    expect(text).not.toMatch(/"(min|max)(Length|Items|imum)"/);
    expect(text).toMatch(/maxLength 900/);
  });

  it("cuts what runs over instead of losing the answer", () => {
    const bands = { taskResponse: 10, coherence: 5, lexical: 5, grammar: 5 };
    const long = { bands, summaryVi: "a".repeat(2000), strengthsVi: Array(9).fill("b"), issues: [], upgrades: [], structureVi: "", rewrite: "c" };
    expect(writingModelSchema.safeParse(long).success).toBe(false);
    const fitted = writingModelSchema.parse(fitToSchema(schema, long));
    expect(fitted.bands.taskResponse).toBe(9);
    expect(fitted.summaryVi).toHaveLength(900);
    expect(fitted.strengthsVi).toHaveLength(4);
  });
});
