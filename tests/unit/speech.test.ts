import { describe, expect, it } from "vitest";

import { pickVoice } from "@/lib/speech";

const v = (name: string, lang: string) => ({ name, lang }) as SpeechSynthesisVoice;

describe("pickVoice", () => {
  it("prefers the requested accent and natural voices", () => {
    const voices = [
      v("Vietnamese", "vi-VN"),
      v("Basic US", "en-US"),
      v("Daniel", "en-GB"),
      v("Google UK English", "en-GB"),
    ];
    expect(pickVoice(voices, "en-GB")?.name).toBe("Google UK English");
    expect(pickVoice(voices, "en-US")?.name).toBe("Basic US");
  });

  it("falls back to any English voice, including en_GB style tags", () => {
    expect(pickVoice([v("A", "vi-VN"), v("B", "en_AU")], "en-GB")?.name).toBe("B");
    expect(pickVoice([v("A", "en_GB")], "en-GB")?.name).toBe("A");
  });

  it("returns null when the device has no English voice", () => {
    expect(pickVoice([v("A", "vi-VN")], "en-GB")).toBeNull();
  });
});
