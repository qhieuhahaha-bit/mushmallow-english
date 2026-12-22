import Link from "next/link";

import { Progress } from "@/components/ui/progress";
import { weakAreas, type AreaResult } from "@/lib/learning/roadmap-core";

/** Right answers per area, plus where to start. Works on the server and in the browser. */
export function AreaDiagnosis({
  results,
  daysByArea,
}: {
  results: AreaResult[];
  /** Upcoming programme days that train each area. */
  daysByArea: Record<string, { day: number; title: string }[]>;
}) {
  const weak = weakAreas(results);
  const strong = results.filter((r) => r.total > 0 && !weak.includes(r));
  return (
    <div className="space-y-5">
      <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {results.map((r) => (
          <li key={r.tag} className="space-y-1">
            <p className="flex justify-between gap-3 text-sm">
              <span className="font-medium">{r.title}</span>
              <span className="text-muted-foreground tabular-nums">
                {r.correct}/{r.total}
              </span>
            </p>
            <Progress value={r.total ? (100 * r.correct) / r.total : 0} aria-label={`${r.title}: đúng ${r.correct} trên ${r.total}`} />
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        Mỗi mảng chỉ có 2–3 câu, nên kết quả này cho biết nên bắt đầu từ đâu, chưa phải đánh giá đầy đủ và không phải band
        IELTS.
      </p>
      {strong.length > 0 && (
        <p>
          <span className="font-semibold">Đang vững: </span>
          {strong.map((r) => r.title).join(", ")}.
        </p>
      )}
      {weak.length > 0 ? (
        <div className="space-y-2">
          <h3 className="font-semibold">Nên ưu tiên</h3>
          <ol className="list-decimal space-y-2 pl-5">
            {weak.map((r) => (
              <li key={r.tag}>
                <span className="font-medium">{r.title}</span>
                {(daysByArea[r.tag] ?? []).length > 0 && (
                  <span className="block text-sm">
                    {daysByArea[r.tag].map((d, i) => (
                      <span key={d.day}>
                        {i > 0 && " · "}
                        <Link href={`/roadmap/${d.day}`} className="underline underline-offset-4">
                          Ngày {d.day}: <span lang="en">{d.title}</span>
                        </Link>
                      </span>
                    ))}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <p>Không có mảng nào yếu rõ rệt. Bạn học theo thứ tự lộ trình là phù hợp.</p>
      )}
    </div>
  );
}
