"use client";

import { useState } from "react";

import { SpeakButton } from "@/components/chinese/speak-button";
import { useSpeak } from "@/components/chinese/use-speak";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { PinyinGroup, PinyinSound } from "@/types/content";

function SoundPanel({ sound }: { sound: PinyinSound }) {
  return (
    <section
      aria-live="polite"
      aria-label="Cách đọc âm đang chọn"
      className="sticky top-16 z-10 h-fit rounded-xl border bg-card p-4 max-lg:-mx-4 max-lg:rounded-none max-lg:border-x-0 lg:top-24 lg:order-last lg:p-6"
    >
      <div className="flex items-center gap-4 lg:flex-col lg:items-start">
        <p lang="zh-Latn-pinyin" className="min-w-16 text-4xl font-bold text-primary lg:text-7xl">
          {sound.symbol}
        </p>
        <div className="flex items-center gap-3">
          <SpeakButton text={sound.sample.hanzi} />
          <p className="leading-snug">
            <span lang="zh-CN" className="text-xl font-medium">
              {sound.sample.hanzi}
            </span>{" "}
            <span lang="zh-Latn-pinyin" className="font-medium text-primary">
              {sound.sample.pinyin}
            </span>
            <span className="block text-sm text-muted-foreground">{sound.sample.meaning}</span>
          </p>
        </div>
      </div>
      <p className="mt-3 max-lg:min-h-18 max-lg:text-sm lg:mt-5">{sound.tip}</p>
    </section>
  );
}

function SoundGroups({ groups }: { groups: PinyinGroup[] }) {
  const { play } = useSpeak();
  const [selected, setSelected] = useState(groups[0]?.sounds[0]);
  if (!selected) return null;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:gap-8">
      <SoundPanel sound={selected} />
      <div className="grid gap-6">
        {groups.map((group) => (
          <section key={group.title}>
            <h2 className="mb-3 font-semibold">{group.title}</h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-2">
              {group.sounds.map((sound) => (
                <button
                  key={sound.symbol}
                  type="button"
                  lang="zh-Latn-pinyin"
                  aria-pressed={sound === selected}
                  onClick={() => {
                    setSelected(sound);
                    play(sound.sample.hanzi);
                  }}
                  className={cn(
                    "h-14 rounded-lg border bg-card text-xl font-semibold transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60",
                    sound === selected && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {sound.symbol}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export function SoundTable({ initials, finals }: { initials: PinyinGroup[]; finals: PinyinGroup[] }) {
  return (
    <Tabs defaultValue="initials" className="gap-6">
      <TabsList>
        <TabsTrigger value="initials">Thanh mẫu</TabsTrigger>
        <TabsTrigger value="finals">Vận mẫu</TabsTrigger>
      </TabsList>
      <TabsContent value="initials">
        <SoundGroups groups={initials} />
      </TabsContent>
      <TabsContent value="finals">
        <SoundGroups groups={finals} />
      </TabsContent>
    </Tabs>
  );
}
