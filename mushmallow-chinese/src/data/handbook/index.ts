import type { HandbookGuide, HandbookOutline } from "@/types/handbook";

import customs from "./van-hoa.json";
import dialogues from "./hoi-thoai.json";
import workDialogues from "./hoi-thoai-hoc-lam.json";
import grammar from "./ngu-phap.json";
import idioms from "./thanh-ngu.json";
import lookalikes from "./tu-de-nham.json";
import measures from "./luong-tu.json";
import mistakes from "./loi-hay-mac.json";
import phrases from "./mau-cau.json";
import sinoVietnamese from "./han-viet.json";
import slang from "./khau-ngu.json";

/** Things to look up at any time, outside the HSK lessons. */
export const HANDBOOK: HandbookGuide[] = [
  sinoVietnamese,
  mistakes,
  lookalikes,
  measures,
  grammar,
  phrases,
  dialogues,
  workDialogues,
  idioms,
  customs,
  slang,
];

export const HANDBOOK_OUTLINE: HandbookOutline[] = HANDBOOK.map(({ id, title, mark, summary }) => ({
  id,
  title,
  mark,
  summary,
}));
