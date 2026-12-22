import showcase from "@content/samples/design-showcase.json";
import speakingDemo from "@content/samples/speaking-demo.json";

import { locateIssues, overallBand } from "@/lib/ai/feedback-schema";
import { modelAnswersSchema, speakingStudioModelSchema, type StudioFeedback } from "@/lib/ai/speaking-schema";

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

/** The hand-written example shown on /speaking/demo. It never touches a learner's own text. */
export function loadSpeakingDemo() {
  const { corrected, ...marking } = speakingStudioModelSchema.parse(speakingDemo.marking);
  const feedback: StudioFeedback = {
    ...marking,
    kind: "speaking_studio",
    overall: overallBand(marking.bands),
    issues: locateIssues(speakingDemo.text, marking.issues),
  };
  return { question: speakingDemo.question, text: speakingDemo.text, corrected, feedback, modelAnswers: modelAnswersSchema.parse(speakingDemo.modelAnswers) };
}
