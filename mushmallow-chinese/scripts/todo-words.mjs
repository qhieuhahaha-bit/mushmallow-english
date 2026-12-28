// npm run words:todo -- 1   → data-import/hsk1-con-thieu.csv
import { writeFileSync } from "node:fs";

import { toCsv } from "./lib/csv.mjs";
import { COLUMNS } from "./lib/import-words.mjs";
import { SYLLABUS, syllabusLevel } from "./lib/syllabus.mjs";
import { readUnits } from "./lib/units.mjs";

const level = process.argv[2] ?? "";
if (!["1", "2", "3", "4", "5", "6", "7"].includes(level)) {
  console.error("Cách dùng: npm run words:todo -- <1|2|3|4|5|6|7>  (7 là HSK 7–9)");
  process.exit(1);
}
const units = readUnits();
const have = new Set(units.flatMap((u) => u.words.map((w) => w.hanzi)));
const missing = SYLLABUS.filter((w) => w.level === syllabusLevel(level) && !have.has(w.hanzi));
const first = units.filter((u) => u.level === Number(level)).length + 1;
const PER_UNIT = 10;
const rows = missing.map((w, i) => ({
  level,
  unit: String(first + Math.floor(i / PER_UNIT)),
  hanzi: w.hanzi,
  pinyin: w.pinyin,
  pos: w.pos.join("|"),
}));
const file = `data-import/hsk${level}-con-thieu.csv`;
writeFileSync(file, toCsv(COLUMNS, rows));
console.log(`Đã ghi ${rows.length} từ còn thiếu của HSK ${level} vào ${file}`);
