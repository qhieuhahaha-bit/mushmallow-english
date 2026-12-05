import type { LexicalItem } from "@/lib/content/schema";

const POS_LABEL: Record<string, string> = {
  n: "Danh từ (n)",
  v: "Động từ (v)",
  adj: "Tính từ (adj)",
  adv: "Trạng từ (adv)",
};

export function WordFamilyTable({
  root,
  rootPos,
  rootIpa,
  rootMeaning,
  family,
}: {
  root: string;
  rootPos: string;
  rootIpa: string;
  rootMeaning: string;
  family: LexicalItem["family"];
}) {
  const rows = [
    { form: root, pos: rootPos, ipa: rootIpa, meaningVi: rootMeaning, exampleEn: undefined, exampleVi: undefined },
    ...family,
  ];
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Họ từ của {root}</caption>
        <thead>
          <tr className="bg-lavender-soft text-lavender-ink">
            <th scope="col" className="px-4 py-2.5 text-left font-semibold">
              Từ
            </th>
            <th scope="col" className="px-4 py-2.5 text-left font-semibold">
              Loại từ
            </th>
            <th scope="col" className="px-4 py-2.5 text-left font-semibold">
              Nghĩa và ví dụ
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.form + r.pos} className="border-t align-top">
              <td className="px-4 py-2.5">
                <span lang="en" className="font-semibold">
                  {r.form}
                </span>
                <span className="ipa block text-[0.95rem] text-muted-foreground">{r.ipa}</span>
              </td>
              <td className="px-4 py-2.5 whitespace-nowrap">{POS_LABEL[r.pos] ?? r.pos}</td>
              <td className="px-4 py-2.5">
                {r.meaningVi}
                {r.exampleEn && (
                  <span className="block text-muted-foreground">
                    <span lang="en" className="italic">
                      {r.exampleEn}
                    </span>
                    {r.exampleVi && <> ({r.exampleVi})</>}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
