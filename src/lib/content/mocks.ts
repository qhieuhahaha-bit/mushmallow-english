import "server-only";

import { getBundle } from "./repository";
import { findPrompt } from "./prompts";
import type { MockFile } from "./schema";
import { findTest } from "./tests";

export function allMocks(): MockFile[] {
  return getBundle()
    .mocks.slice()
    .sort((a, b) => a.position - b.position);
}

export function findMock(slug: string): MockFile | null {
  return allMocks().find((m) => m.slug === slug) ?? null;
}

/** The full mock a Listening or Reading test is part of. */
export function mockOfTest(testSlug: string): MockFile | null {
  return allMocks().find((m) => m.listening === testSlug || m.reading === testSlug) ?? null;
}

export function mockParts(m: MockFile) {
  return {
    listening: findTest(m.listening)!,
    reading: findTest(m.reading)!,
    writing: m.writing.map((s) => findPrompt(s)!),
    speaking: m.speaking.map((s) => findPrompt(s)!),
  };
}
