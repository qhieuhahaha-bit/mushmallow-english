"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";

import { ErrorState } from "@/components/states/error-state";
import { Button } from "@/components/ui/button";

function errorDigest(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "digest" in error && typeof error.digest === "string") {
    return error.digest;
  }
  return undefined;
}

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = errorDigest(error);
  return (
    <ErrorState
      description={
        <>
          Trang gặp lỗi khi hiển thị. Anh/chị bấm &quot;Thử lại&quot;; nếu vẫn lỗi, hãy báo cho quản trị viên
          {digest ? (
            <>
              {" "}
              kèm mã lỗi <code className="font-mono">{digest}</code>
            </>
          ) : null}
          .
        </>
      }
      action={
        <Button onClick={() => retry()} variant="outline">
          <RotateCcw aria-hidden /> Thử lại
        </Button>
      }
    />
  );
}
