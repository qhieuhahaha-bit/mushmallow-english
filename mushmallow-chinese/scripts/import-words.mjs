// npm run words:import -- data-import/my-words.csv
import { readFileSync } from "node:fs";

import { parseCsv } from "./lib/csv.mjs";
import { importWords } from "./lib/import-words.mjs";
import { readUnits, writeUnits } from "./lib/units.mjs";

const file = process.argv[2];
if (!file) {
  console.error("Cách dùng: npm run words:import -- <file.csv>");
  process.exit(1);
}
// Rows without a meaning are words nobody has filled in yet, so a half-finished list can be imported.
let rows;
try {
  rows = parseCsv(readFileSync(file, "utf8"));
} catch (error) {
  console.error(`Lỗi     ${error.message}`);
  process.exit(1);
}
const filled = rows.filter((row) => row.meaning);
const { units, errors, warnings, counts } = importWords(readUnits(), filled);

warnings.forEach((w) => console.warn(`Lưu ý   ${w}`));
if (errors.length > 0) {
  errors.forEach((e) => console.error(`Lỗi     ${e}`));
  console.error(`\nCó ${errors.length} lỗi. Chưa ghi gì, hãy sửa file CSV rồi chạy lại.`);
  process.exit(1);
}
await writeUnits(units);
console.log(
  `Thêm ${counts.added} từ, cập nhật ${counts.updated} từ, bỏ qua ${rows.length - filled.length} dòng chưa có nghĩa.`,
);
