"use client";

import { Volume2 } from "lucide-react";

import { useSpeak } from "@/components/chinese/use-speak";
import { Button } from "@/components/ui/button";
import { useVoiceStatus } from "@/lib/speech";
import { cn } from "@/lib/utils";

export function SpeakButton({ text, label, className }: { text: string; label?: string; className?: string }) {
  const { play, playing, supported } = useSpeak();

  return (
    <Button
      variant="secondary"
      size="icon"
      className={cn("rounded-full", playing && "bg-primary text-primary-foreground hover:bg-primary", className)}
      aria-label={label ?? `Nghe phát âm: ${text}`}
      disabled={!supported}
      onClick={() => play(text)}
    >
      <Volume2 />
    </Button>
  );
}

/** Explains why there is no sound, and what to do about it. Renders nothing when audio works. */
export function VoiceNotice() {
  const status = useVoiceStatus();
  if (status === "loading" || status === "ready") return null;
  return (
    <p role="status" className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
      {status === "unsupported"
        ? "Trình duyệt này không hỗ trợ đọc văn bản. Hãy mở bằng Chrome, Edge hoặc Safari để nghe phát âm."
        : "Thiết bị chưa có giọng đọc tiếng Trung. Hãy thêm giọng tiếng Trung (Trung Quốc) trong phần cài đặt ngôn ngữ của máy, rồi tải lại trang."}
    </p>
  );
}
