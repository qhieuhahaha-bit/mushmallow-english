import { getUnits } from "@/data";
import { HSK_LEVELS } from "@/data/hsk-levels";
import type { UnitOutline } from "@/types/content";

/** Every unit in learning order, without its content. Server pages pass this to client components. */
export const UNIT_OUTLINE: UnitOutline[] = HSK_LEVELS.flatMap(getUnits).map((unit) => ({
  id: unit.id,
  level: unit.level,
  order: unit.order,
  title: unit.title,
  titleZh: unit.titleZh,
  mark: unit.mark,
  description: unit.description,
  wordCount: unit.words.length,
  extraCount: unit.extra.length,
}));
