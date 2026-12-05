import { describe, expect, it } from "vitest";

import showcase from "@content/samples/design-showcase.json";
import { blockSchema, lessonSchema, lexicalItemSchema } from "@/lib/content/schema";

describe("content schema", () => {
  it("accepts the design showcase sample", () => {
    expect(lessonSchema.safeParse(showcase.lesson).success).toBe(true);
    expect(lexicalItemSchema.safeParse(showcase.word).success).toBe(true);
  });

  it("marks the sample as an unreviewed AI draft", () => {
    expect(showcase.lesson.meta.reviewStatus).toBe("ai_draft");
    expect(showcase.word.meta.reviewStatus).toBe("ai_draft");
  });

  it("rejects a table row with the wrong number of cells", () => {
    const result = blockSchema.safeParse({ type: "table", headers: ["A", "B"], rows: [["only one"]] });
    expect(result.success).toBe(false);
  });

  it("rejects a malformed YouTube id", () => {
    const result = blockSchema.safeParse({
      type: "video",
      provider: "youtube",
      videoId: "not-an-id",
      title: "x",
      channel: "y",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown block type", () => {
    expect(blockSchema.safeParse({ type: "marquee", text: "hi" }).success).toBe(false);
  });

  it("requires at least one example for a vocabulary item", () => {
    const bad = { ...showcase.word, examples: [] };
    expect(lexicalItemSchema.safeParse(bad).success).toBe(false);
  });
});
