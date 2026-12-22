import type { UnitOutline } from "@/types/content";

export const unitHref = (unit: Pick<UnitOutline, "level" | "order">) => `/hsk/${unit.level}/${unit.order}`;
