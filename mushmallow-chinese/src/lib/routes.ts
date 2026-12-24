import type { UnitOutline } from "@/types/content";
import type { StoryOutline } from "@/types/story";

export const unitHref = (unit: Pick<UnitOutline, "level" | "order">) => `/hsk/${unit.level}/${unit.order}`;

export const chapterHref = ({ number }: Pick<StoryOutline, "number">) => `/truyen/${number}`;

export const handbookHref = (id: string) => `/cam-nang/${id}`;
