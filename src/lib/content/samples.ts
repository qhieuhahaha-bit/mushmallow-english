import showcase from "@content/samples/design-showcase.json";

import { lessonSchema, lexicalItemSchema } from "./schema";

/**
 * Sample content for the design system page. Parsed with the same schemas as
 * real content, so a malformed sample fails the build instead of rendering badly.
 */
export function loadDesignShowcase() {
  return {
    lesson: lessonSchema.parse(showcase.lesson),
    word: lexicalItemSchema.parse(showcase.word),
  };
}
