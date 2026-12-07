import { ArrowLeftRight, Link2 } from "lucide-react";

import { MistakeBox } from "@/components/content/mistake-box";
import { ContentProvenance } from "@/components/content/review-status-badge";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { LexicalItem } from "@/lib/content/schema";

import { SaveWordButton } from "./save-word-button";
import { SpeakButton } from "./speak-button";
import { WordFamilyTable } from "./word-family-table";

const POS_SHORT: Record<string, string> = { n: "noun", v: "verb", adj: "adjective", adv: "adverb" };

/** `program` tells which copy of the word to save: Foundation and IELTS each have their own. */
export function WordCard({ item, program = "foundation" }: { item: LexicalItem; program?: "foundation" | "ielts" }) {
  return (
    <Card className="gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 lang="en" className="text-2xl font-semibold">
              {item.headword}
            </h3>
            <Badge variant="lavender">{POS_SHORT[item.pos] ?? item.pos}</Badge>
            {item.cefr && <Badge variant="muted">{item.cefr}</Badge>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="flex items-center">
              <span className="mr-1 text-xs text-muted-foreground">UK</span>
              <span className="ipa text-lg">{item.ipa.uk}</span>
              <SpeakButton text={item.headword} accent="en-GB" />
            </span>
            {item.ipa.us && (
              <span className="flex items-center">
                <span className="mr-1 text-xs text-muted-foreground">US</span>
                <span className="ipa text-lg">{item.ipa.us}</span>
                <SpeakButton text={item.headword} accent="en-US" />
              </span>
            )}
          </div>
        </div>
        <SaveWordButton word={{ program, type: item.type, headword: item.headword, pos: item.pos }} />
      </header>

      <section className="space-y-1">
        <p className="text-lg font-medium">{item.meaningVi}</p>
        {item.definitionEn && (
          <p lang="en" className="text-muted-foreground italic">
            {item.definitionEn}
          </p>
        )}
      </section>

      {item.usageVi && (
        <section className="rounded-lg bg-butter-soft px-4 py-3 text-sm leading-relaxed text-foreground">
          <span className="font-semibold text-butter-ink">Cách dùng: </span>
          {item.usageVi}
        </section>
      )}

      <section className="space-y-2">
        <h4 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Ví dụ</h4>
        <ul className="space-y-3">
          {item.examples.map((ex) => (
            <li key={ex.en} className="border-l-2 border-sage pl-3">
              <div className="flex items-start gap-1">
                <p lang="en" className="flex-1 font-medium">
                  {ex.en}
                </p>
                <SpeakButton text={ex.en} label="Nghe câu" className="-mt-0.5 shrink-0" />
              </div>
              <p className="text-muted-foreground">{ex.vi}</p>
              {ex.analysisVi && <p className="mt-1 text-sm text-sage-ink">{ex.analysisVi}</p>}
            </li>
          ))}
        </ul>
      </section>

      {item.collocations.length > 0 && (
        <section className="space-y-2">
          <h4 className="flex items-center gap-1.5 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            <Link2 className="size-4" aria-hidden /> Collocation
          </h4>
          <div className="flex flex-wrap gap-2">
            {item.collocations.map((c) => (
              <Badge key={c} variant="butter" lang="en" className="text-sm">
                {c}
              </Badge>
            ))}
          </div>
        </section>
      )}

      {(item.synonyms.length > 0 || item.antonyms.length > 0) && (
        <section className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <h4 className="flex items-center gap-1.5 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
              <ArrowLeftRight className="size-4" aria-hidden /> Đồng nghĩa / gần nghĩa
            </h4>
            {item.synonyms.length ? (
              <ul className="space-y-1 text-sm">
                {item.synonyms.map((s) => (
                  <li key={s.text}>
                    <span lang="en" className="font-medium">
                      {s.text}
                    </span>
                    {s.note && <span className="text-muted-foreground">: {s.note}</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Không có</p>
            )}
          </div>
          <div className="space-y-1.5">
            <h4 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Trái nghĩa</h4>
            {item.antonyms.length ? (
              <ul className="space-y-1 text-sm">
                {item.antonyms.map((s) => (
                  <li key={s.text}>
                    <span lang="en" className="font-medium">
                      {s.text}
                    </span>
                    {s.note && <span className="text-muted-foreground">: {s.note}</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Không có từ trái nghĩa phổ biến</p>
            )}
          </div>
        </section>
      )}

      {item.family.length > 0 && (
        <section className="space-y-2">
          <h4 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Họ từ (Word family)</h4>
          <WordFamilyTable
            root={item.headword}
            rootPos={item.pos}
            rootIpa={item.ipa.uk}
            rootMeaning={item.meaningVi}
            family={item.family}
          />
        </section>
      )}

      {item.commonMistakes.length > 0 && (
        <section className="space-y-2">
          <h4 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Lỗi thường gặp</h4>
          {item.commonMistakes.map((m) => (
            <MistakeBox key={m.wrong} {...m} />
          ))}
        </section>
      )}

      <footer className="border-t pt-3">
        <ContentProvenance meta={item.meta} />
      </footer>
    </Card>
  );
}
