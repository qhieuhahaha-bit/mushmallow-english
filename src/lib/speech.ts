/**
 * Reads English aloud with the browser's speech synthesis (free, no server).
 * Browsers differ: Chrome loads voices late, iOS stays silent in silent mode,
 * some Android phones have no English voice. speak() reports such problems
 * through `onProblem` so the page can tell the learner what to do.
 */
export type Accent = "en-GB" | "en-US" | "en-AU";
export type SpeechProblem = "unsupported" | "no-english-voice" | "blocked";

export function speechSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

/**
 * Best voice for an accent: same accent, then any English voice. `variant`
 * picks a different voice of that accent where the device has several, so
 * two speakers in a dialogue do not sound the same.
 */
export function pickVoice(voices: SpeechSynthesisVoice[], accent: Accent, variant = 0): SpeechSynthesisVoice | null {
  const norm = (lang: string) => lang.replace("_", "-").toLowerCase();
  const want = accent.toLowerCase();
  const english = voices.filter((v) => norm(v.lang).startsWith("en"));
  const exact = english.filter((v) => norm(v.lang) === want);
  // Prefer natural/online voices, which sound much better where available.
  const isBetter = (v: SpeechSynthesisVoice) => /natural|google|enhanced|premium|siri/i.test(v.name);
  const ranked = (list: SpeechSynthesisVoice[]) => [...list.filter(isBetter), ...list.filter((v) => !isBetter(v))];
  const pool = exact.length ? ranked(exact) : ranked(english);
  return pool.length ? pool[variant % pool.length] : null;
}

let primed = false;
/** Ask the browser to load its voices early (Chrome loads them asynchronously). */
export function primeVoices() {
  if (primed || !speechSupported()) return;
  primed = true;
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", () => window.speechSynthesis.getVoices());
}

/** Drops marks that only guide the eye (↗ ↘ → ‿, the " / " between word groups) so the voice does not read them out. */
export function speakable(text: string) {
  return text
    .replace(/[↗↘→]/g, "")
    .replace(/‿/g, " ")
    .replace(/,?\s+\/\s+/g, ", ")
    .replace(/\s+([,.?!])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function speak(
  text: string,
  {
    accent = "en-GB",
    rate = 0.85,
    pitch = 1,
    variant = 0,
    onStart,
    onEnd,
    onProblem,
  }: {
    accent?: Accent;
    rate?: number;
    /** 0–2; lower sounds deeper. Used to tell speakers apart. */
    pitch?: number;
    /** Which of the matching voices to use (see pickVoice). */
    variant?: number;
    onStart?: () => void;
    onEnd?: () => void;
    onProblem?: (problem: SpeechProblem) => void;
  } = {},
) {
  if (!speechSupported()) {
    onProblem?.("unsupported");
    return;
  }
  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  const voice = pickVoice(voices, accent, variant);
  if (voices.length > 0 && !voice) {
    onProblem?.("no-english-voice");
    return;
  }

  const utterance = new SpeechSynthesisUtterance(speakable(text));
  utterance.lang = voice?.lang ?? accent;
  if (voice) utterance.voice = voice;
  utterance.rate = rate;
  utterance.pitch = pitch;

  let started = false;
  const watchdog = window.setTimeout(() => {
    if (!started) {
      synth.cancel();
      onEnd?.();
      onProblem?.("blocked");
    }
  }, 4000);
  utterance.onstart = () => {
    started = true;
    onStart?.();
  };
  utterance.onend = () => {
    window.clearTimeout(watchdog);
    onEnd?.();
  };
  utterance.onerror = (e) => {
    window.clearTimeout(watchdog);
    onEnd?.();
    if (e.error !== "interrupted" && e.error !== "canceled") onProblem?.("blocked");
  };

  // Chrome can get stuck paused, and drops an utterance queued right after cancel().
  if (synth.speaking || synth.pending) synth.cancel();
  synth.resume();
  synth.speak(utterance);
}

export const SPEECH_PROBLEM_TEXT: Record<SpeechProblem, string> = {
  unsupported: "Trình duyệt này không có chức năng đọc. Hãy thử Chrome, Edge hoặc Safari bản mới.",
  "no-english-voice":
    "Thiết bị chưa có giọng đọc tiếng Anh. Trên Android: Cài đặt → Quản lý chung → Chuyển văn bản thành giọng nói → tải giọng tiếng Anh. Trên Windows: Cài đặt → Thời gian và ngôn ngữ → Giọng nói → thêm giọng English.",
  blocked:
    "Không phát được âm thanh. Hãy kiểm tra âm lượng, tắt chế độ im lặng (iPhone: gạt nút bên hông) rồi bấm lại. Nếu vẫn không được, thử trình duyệt Chrome hoặc Safari.",
};
