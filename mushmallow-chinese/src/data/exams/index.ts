import type { HskLevel } from "@/types/content";
import type { MockExam } from "@/types/exam";

import hsk1 from "./hsk1.json";
import hsk2 from "./hsk2.json";
import hsk3 from "./hsk3.json";
import hsk4 from "./hsk4.json";

export const EXAMS = [hsk1, hsk2, hsk3, hsk4] as unknown as MockExam[];

export const getExam = (level: HskLevel) => EXAMS.find((exam) => exam.level === level);
