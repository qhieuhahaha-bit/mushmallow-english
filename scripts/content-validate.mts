/**
 * npm run content:validate
 * Checks every file in content/ against the schema and the cross-file rules.
 * Exits with code 1 when anything is wrong.
 */
import { countDrafts, formatProblems, validateContent } from "../src/lib/content/validate";
import { loadContentFiles } from "./lib/load-content.mts";

const { raw, unreadable } = loadContentFiles();
const { bundle, problems } = validateContent(raw);

if (unreadable.length) console.error(unreadable.join("\n"));
if (problems.length) console.error(formatProblems(problems));

const items = bundle.vocabulary.reduce((n, f) => n + f.items.length, 0);
const questions = bundle.exercises.reduce((n, e) => n + e.questions.length, 0);
console.log(
  `${raw.length + unreadable.length} file · ${bundle.lessons.length} bài học · ${items} mục từ · ${bundle.exercises.length} bộ bài tập (${questions} câu)`,
);
console.log(`${problems.length + unreadable.length} lỗi · ${countDrafts(bundle)} mục chưa duyệt`);
process.exit(problems.length || unreadable.length ? 1 : 0);
