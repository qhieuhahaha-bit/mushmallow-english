import type { HskLevel } from "@/types/content";
import type { MockExam } from "@/types/exam";

import hsk1 from "./hsk1.json";
import hsk1Second from "./hsk1-2.json";
import hsk2 from "./hsk2.json";
import hsk2Second from "./hsk2-2.json";
import hsk3 from "./hsk3.json";
import hsk3Second from "./hsk3-2.json";
import hsk4 from "./hsk4.json";
import hsk4Second from "./hsk4-2.json";
import hsk5 from "./hsk5.json";
import hsk5Second from "./hsk5-2.json";
import hsk6 from "./hsk6.json";
import hsk6Second from "./hsk6-2.json";
import hsk7 from "./hsk7.json";
import hsk7Second from "./hsk7-2.json";

export const EXAMS = [
  hsk1,
  hsk1Second,
  hsk2,
  hsk2Second,
  hsk3,
  hsk3Second,
  hsk4,
  hsk4Second,
  hsk5,
  hsk5Second,
  hsk6,
  hsk6Second,
  hsk7,
  hsk7Second,
] as unknown as MockExam[];

/** Papers of a level are numbered from 1; the number is the end of the id. */
export const getExam = (level: HskLevel, paper = 1) => EXAMS.find((exam) => exam.id === `hsk${level}-chuan-${paper}`);
