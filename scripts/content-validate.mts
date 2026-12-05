/**
 * npm run content:validate
 * Checks every file in content/ against the schema and the cross-file rules.
 * Exits with code 1 when anything is wrong.
 */
import { formatProblems, validateContent } from "../src/lib/content/validate";
import { loadContentFiles } from "./lib/load-content.mts";

const { raw, unreadable } = loadContentFiles();
const { files, problems } = validateContent(raw);

if (unreadable.length) console.error(unreadable.join("\n"));
if (problems.length) console.error(formatProblems(problems));

const drafts = files.filter(({ file }) =>
  file.kind === "lesson"
    ? file.meta.reviewStatus !== "approved"
    : file.items.some((i) => i.meta.reviewStatus !== "approved"),
).length;

console.log(
  `${files.length}/${raw.length + unreadable.length} file hợp lệ · ${problems.length + unreadable.length} lỗi · ${drafts} file còn nội dung chưa duyệt`,
);
process.exit(problems.length || unreadable.length ? 1 : 0);
