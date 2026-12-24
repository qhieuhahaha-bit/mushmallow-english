import { cn } from "@/lib/utils";

export function Feedback({ right, children }: { right: boolean; children: React.ReactNode }) {
  return (
    <div role="status" className={cn("mt-5 rounded-lg border-2 p-4", right ? "border-primary" : "border-seal")}>
      <p className={cn("mb-2 font-semibold", right ? "text-primary" : "text-seal")}>
        {right ? "Chính xác!" : "Chưa đúng. Đáp án là:"}
      </p>
      {children}
    </div>
  );
}
