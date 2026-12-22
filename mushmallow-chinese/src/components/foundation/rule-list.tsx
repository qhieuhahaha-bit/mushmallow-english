import { SampleChip } from "@/components/chinese/sample-chip";
import type { Rule } from "@/types/content";

export function RuleList({ rules }: { rules: Rule[] }) {
  return (
    <div className="grid gap-10">
      {rules.map((rule) => (
        <section key={rule.id}>
          <h3 className="mb-4 text-lg font-semibold">{rule.title}</h3>
          <div className="grid gap-6 border-l-2 pl-4 sm:pl-6">
            {rule.cases.map((item) => (
              <div key={item.when}>
                <p className="text-muted-foreground">{item.when}</p>
                <p className="mb-3 font-medium">{item.result}</p>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {item.examples.map((sample) => (
                    <SampleChip key={sample.hanzi} sample={sample} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
