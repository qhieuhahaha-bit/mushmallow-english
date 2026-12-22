import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { VoiceNotice } from "@/components/chinese/speak-button";
import { Game } from "@/components/games/game";
import { PageHeader } from "@/components/layout/page-header";
import { GAMES } from "@/data/games";

export const dynamicParams = false;

export function generateStaticParams() {
  return GAMES.map(({ id }) => ({ game: id }));
}

async function findGame(params: PageProps<"/tro-choi/[game]">["params"]) {
  const { game } = await params;
  return GAMES.find(({ id }) => id === game);
}

export async function generateMetadata({ params }: PageProps<"/tro-choi/[game]">): Promise<Metadata> {
  return { title: (await findGame(params))?.title };
}

export default async function Page({ params }: PageProps<"/tro-choi/[game]">) {
  const game = await findGame(params);
  if (!game) notFound();
  return (
    <>
      <Link
        href="/tro-choi"
        className="mb-4 inline-flex items-center gap-1.5 rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60"
      >
        <ArrowLeft className="size-4" aria-hidden /> Trò chơi
      </Link>
      <PageHeader title={game.title} description={game.summary} />
      <div className="mb-6 empty:hidden">
        <VoiceNotice />
      </div>
      <Game key={game.id} game={game} />
    </>
  );
}
