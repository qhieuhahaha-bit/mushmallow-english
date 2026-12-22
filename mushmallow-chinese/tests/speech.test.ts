import { describe, expect, it } from "vitest";

import { pickMandarinVoice } from "@/lib/speech";

const v = (lang: string, localService = false) => ({ lang, localService });

describe("pickMandarinVoice", () => {
  it("prefers mainland Mandarin, including Android's underscore tag", () => {
    expect(pickMandarinVoice([v("en-US"), v("zh-TW", true), v("zh_CN")])?.lang).toBe("zh_CN");
  });

  it("never falls back to Cantonese", () => {
    expect(pickMandarinVoice([v("zh-HK", true), v("yue-HK")])).toBeNull();
  });
});
