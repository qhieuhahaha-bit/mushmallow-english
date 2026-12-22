import type { Metadata } from "next";

import { GameList } from "@/components/games/game-list";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Trò chơi" };

export default function Page() {
  return (
    <>
      <PageHeader title="Trò chơi" description="Mỗi ván một đến hai phút, chơi bằng chính những từ bạn đã học." />
      <GameList />
    </>
  );
}
