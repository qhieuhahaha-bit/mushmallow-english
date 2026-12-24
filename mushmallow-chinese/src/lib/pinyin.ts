const TONES: Record<string, string> = { "\u0304": "1", "\u0301": "2", "\u030c": "3", "\u0300": "4" };

const SYLLABLE = /(?:[zcs]h|[bpmfdtnlgkhjqxzcsryw])?[aeiouü]+(?:ng(?![aeiouü])|n(?![aeiouü])|r(?![aeiouü]))?/g;

/** "xuésheng" → ["xue2", "sheng"]: one entry per syllable, with the tone as a digit. */
export function syllables(pinyin: string): string[] {
  return pinyin
    .toLowerCase()
    .split(/[\s'’]+/)
    .flatMap((part) => {
      // Tones are taken out first, so that the letters alone decide where a syllable ends.
      const tones = new Map<number, string>();
      let plain = "";
      for (const char of part.normalize("NFD")) {
        if (TONES[char]) tones.set(plain.length - 1, TONES[char]);
        else if (char === "\u0308") plain = `${plain.slice(0, -1)}ü`;
        else plain += char;
      }
      return [...plain.matchAll(SYLLABLE)].map((match) => {
        const end = match.index + match[0].length;
        const tone = [...tones].find(([at]) => at >= match.index && at < end)?.[1] ?? "";
        return match[0] + tone;
      });
    });
}
