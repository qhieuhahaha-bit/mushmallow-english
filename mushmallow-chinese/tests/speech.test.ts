import { afterEach, describe, expect, it, vi } from "vitest";

import { pickMandarinVoice, speak, speakLines } from "@/lib/speech";

const v = (lang: string, localService = false) => ({ lang, localService });

describe("pickMandarinVoice", () => {
  it("prefers mainland Mandarin, including Android's underscore tag", () => {
    expect(pickMandarinVoice([v("en-US"), v("zh-TW", true), v("zh_CN")])?.lang).toBe("zh_CN");
  });

  it("never falls back to Cantonese", () => {
    expect(pickMandarinVoice([v("zh-HK", true), v("yue-HK")])).toBeNull();
  });
});

describe("speakLines", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("gives way to whatever is played next", () => {
    vi.useFakeTimers();
    const said: string[] = [];
    let playing: { onend?: () => void } | null = null;
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        constructor(readonly text: string) {}
      },
    );
    vi.stubGlobal("speechSynthesis", {
      speak: (utterance: { text: string; onend?: () => void }) => {
        said.push(utterance.text);
        playing = utterance;
      },
      cancel: () => {
        const cut = playing;
        playing = null;
        cut?.onend?.();
      },
    });
    const line = (text: string) => ({ text, pitch: 1 });
    const [firstEnd, firstCut, secondCut] = [vi.fn(), vi.fn(), vi.fn()];
    speakLines([line("一。"), line("二。")], 1, firstEnd, firstCut);
    speakLines([line("三。"), line("四。")], 1, vi.fn(), secondCut);
    expect(firstCut).toHaveBeenCalledOnce();
    speak("五。", 1);
    expect(secondCut).toHaveBeenCalledOnce();
    vi.runAllTimers();
    expect(said).toEqual(["一。", "三。", "五。"]);
    expect(firstEnd).not.toHaveBeenCalled();
  });
});
