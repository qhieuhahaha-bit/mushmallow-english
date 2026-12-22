/** Browser helpers for recording: formats, microphone errors, WAV conversion. */

/** Best format this browser can record; Safari only offers MP4. */
export function recordingType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", "audio/webm"].find((t) => MediaRecorder.isTypeSupported(t));
}

export const canRecord = () =>
  typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";

export interface MicProblem {
  title: string;
  steps: string[];
}

/** What went wrong with the microphone and how to fix it. */
export function micProblem(error: unknown): MicProblem {
  const name = error instanceof Error ? error.name : String(error);
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
    case "not-allowed":
    case "service-not-allowed":
      return {
        title: "Trình duyệt đang chặn micro",
        steps: [
          "Bấm biểu tượng ổ khoá hoặc cài đặt cạnh thanh địa chỉ, tìm mục Micro và chọn Cho phép.",
          "Trên điện thoại: mở Cài đặt của máy, vào ứng dụng trình duyệt, bật quyền Micro.",
          "Tải lại trang rồi bấm ghi âm lần nữa.",
        ],
      };
    case "NotFoundError":
    case "OverconstrainedError":
    case "audio-capture":
      return { title: "Không tìm thấy micro", steps: ["Cắm tai nghe có micro hoặc kiểm tra micro của máy.", "Chọn đúng micro trong phần cài đặt âm thanh rồi thử lại."] };
    case "NotReadableError":
    case "AbortError":
      return { title: "Micro đang bận", steps: ["Đóng ứng dụng khác đang dùng micro (cuộc gọi, Zoom, Meet).", "Bấm ghi âm lại."] };
    case "unsupported":
      return {
        title: "Trình duyệt này không ghi âm được",
        steps: ["Dùng bản mới của Chrome, Edge, Safari hoặc Firefox, và mở trang bằng địa chỉ https.", "Bạn vẫn có thể gõ câu trả lời vào ô văn bản."],
      };
    default:
      return { title: "Chưa mở được micro", steps: ["Kiểm tra micro và mạng rồi thử lại.", "Bạn vẫn có thể gõ câu trả lời vào ô văn bản."] };
  }
}

/** Decodes a recording and re-encodes its first `maxSeconds` as 16 kHz mono WAV. */
export async function toWav(blob: Blob, maxSeconds: number): Promise<Blob> {
  const RATE = 16000;
  const ctx = new AudioContext();
  try {
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
    const seconds = Math.min(decoded.duration, maxSeconds);
    const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(seconds * RATE)), RATE);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    const samples = (await offline.startRendering()).getChannelData(0);
    return new Blob([encodeWav(samples, RATE)], { type: "audio/wav" });
  } finally {
    void ctx.close();
  }
}

export function encodeWav(samples: Float32Array, rate: number): ArrayBuffer {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const ascii = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  ascii(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  ascii(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  ascii(36, "data");
  v.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, s)) * 0x7fff), true));
  return buf;
}

/** Posts audio to one of the studio's endpoints. MP4 goes as WAV, which the speech service always reads. */
export async function postAudio<T>(url: string, blob: Blob): Promise<({ ok: true } & T) | { ok: false; message: string }> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "content-type": blob.type.split(";")[0] || "audio/webm" }, body: blob });
    return await res.json();
  } catch {
    return { ok: false, message: "Mất kết nối khi gửi bản ghi. Bạn kiểm tra mạng rồi thử lại nhé." };
  }
}

/* ---------------------------- Browser speech recognition ---------------------------- */

export interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  start(): void;
  stop(): void;
}
type Ctor = new () => RecognitionLike;
export function recognitionCtor(): Ctor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}
/** Phones let only one of the recorder and the recogniser use the microphone at a time. */
export const isPhone = () => typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
