import type { HskLevel, Unit } from "@/types/content";

import { hsk1Units } from "./hsk1";
import { hsk2Units } from "./hsk2";
import { hsk3Units } from "./hsk3";
import { hsk4Units } from "./hsk4";
import { hsk5Units } from "./hsk5";
import { hsk6Units } from "./hsk6";
import { hsk7Units } from "./hsk7";

const UNITS: Record<HskLevel, Unit[]> = {
  1: hsk1Units,
  2: hsk2Units,
  3: hsk3Units,
  4: hsk4Units,
  5: hsk5Units,
  6: hsk6Units,
  7: hsk7Units,
};

export function getUnits(level: HskLevel): Unit[] {
  return UNITS[level];
}
