/**
 * Reads English aloud with the browser's speech synthesis (free, no server).
 * Browsers differ: Chrome loads voices late, iOS stays silent in silent mode,
 * some Android phones have no English voice. speak() reports such problems
 * through `onProblem` so the page can tell the learner what to do.
 */
export type Accent = "en-GB" | "en-US";
export type SpeechProblem = "unsupported" | "no-english-voice" | "blocked";

export function speechSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

/** Best voice for an accent: same accent, then any English voice. */
export function pickVoice(voices: SpeechSynthesisVoice[], accent: Accent): SpeechSynthesisVoice | null {
  const norm = (lang: string) => lang.replace("_", "-").toLowerCase();
  const want = accent.toLowerCase();
  const english = voices.filter((v) => norm(v.lang).startsWith("en"));
  const exact = english.filter((v) => norm(v.lang) === want);
  // Prefer natural/online voices, which sound much better where available.
  const better = (list: SpeechSynthesisVoice[]) =>
    list.find((v) => /natural|google|enhanced|premium|siri/i.test(v.name)) ?? list[0];
  return better(exact) ?? better(english) ?? null;
}

let primed = false;
/** Ask the browser to load its voices early (Chrome loads them asynchronously). */
export function primeVoices() {
  if (primed || !speechSupported()) return;
  primed = true;
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", () => window.speechSynthesis.getVoices());
}

export function speak(
  text: string,
  {
    accent = "en-GB",
    rate = 0.85,
    onStart,
    onEnd,
    onProblem,
  }: {
    accent?: Accent;
    rate?: number;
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
  const voice = pickVoice(voices, accent);
  if (voices.length > 0 && !voice) {
    onProblem?.("no-english-voice");
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = voice?.lang ?? accent;
  if (voice) utterance.voice = voice;
  utterance.rate = rate;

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
