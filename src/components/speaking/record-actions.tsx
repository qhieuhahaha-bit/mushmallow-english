"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { deleteSpeaking, markSavedSpeaking } from "@/lib/learning/speaking-actions";

const OFFLINE = { ok: false as const, message: "Mất kết nối. Bạn thử lại nhé." };

/** Mark an answer that has no feedback yet, or delete it with its recordings. */
export function RecordActions({ id, marked }: { id: string; marked: boolean }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [marking, startMark] = useTransition();
  const [deleting, startDelete] = useTransition();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {!marked && (
          <Button
            disabled={marking || deleting}
            onClick={() =>
              startMark(async () => {
                setError(null);
                const res = await markSavedSpeaking(id).catch(() => OFFLINE);
                if (res.ok) router.refresh();
                else setError(res.message);
              })
            }
          >
            {marking && <Loader2 className="animate-spin" aria-hidden />}
            {marking ? "AI đang phân tích, khoảng nửa phút…" : "Gửi phân tích"}
          </Button>
        )}
        {confirming ? (
          <>
            <Button
              variant="destructive"
              disabled={deleting}
              onClick={() =>
                startDelete(async () => {
                  const res = await deleteSpeaking(id).catch(() => OFFLINE);
                  if (res.ok) router.replace("/speaking/history");
                  else setError(res.message);
                })
              }
            >
              Xoá hẳn bài nói và bản ghi
            </Button>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              Giữ lại
            </Button>
          </>
        ) : (
          <Button variant="outline" onClick={() => setConfirming(true)}>
            <Trash2 aria-hidden /> Xoá bài nói
          </Button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
