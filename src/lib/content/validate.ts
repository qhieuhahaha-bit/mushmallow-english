/**
 * Checks content files beyond their schema: duplicates across files and
 * details a schema cannot express. Pure function, so it is unit-tested and
 * shared by `npm run content:validate` and the seed script.
 */

import { contentFileSchema, type Block, type ContentFile } from "./schema";

export interface RawContentFile {
  path: string;
  data: unknown;
}

export interface ValidatedContentFile {
  path: string;
  file: ContentFile;
}

export interface ContentProblem {
  path: string;
  where: string;
  message: string;
}

function checkBlocks(path: string, blocks: Block[], problems: ContentProblem[]) {
  blocks.forEach((block, i) => {
    if (block.type === "example") {
      for (const phrase of block.highlight) {
        if (!block.en.includes(phrase)) {
          problems.push({
            path,
            where: `blocks[${i}].highlight`,
            message: `"${phrase}" không có trong câu ví dụ "${block.en}"`,
          });
        }
      }
      for (const part of block.analysis) {
        if (!block.en.includes(part.part)) {
          problems.push({
            path,
            where: `blocks[${i}].analysis`,
            message: `phần phân tích "${part.part}" không có trong câu ví dụ`,
          });
        }
      }
    }
  });
}

export function validateContent(raw: RawContentFile[]): { files: ValidatedContentFile[]; problems: ContentProblem[] } {
  const problems: ContentProblem[] = [];
  const files: ValidatedContentFile[] = [];
  const lessonSlugs = new Map<string, string>();
  const headwords = new Map<string, string>();
  const topics = new Map<string, { path: string; titleEn: string }>();

  for (const { path, data } of raw) {
    const parsed = contentFileSchema.safeParse(data);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        problems.push({ path, where: issue.path.join(".") || "(file)", message: issue.message });
      }
      continue;
    }
    const file = parsed.data;
    files.push({ path, file });

    if (file.topic) {
      const seen = topics.get(file.topic.slug);
      if (seen && seen.titleEn !== file.topic.titleEn) {
        problems.push({
          path,
          where: "topic",
          message: `chủ đề "${file.topic.slug}" có tên khác với file ${seen.path}`,
        });
      } else topics.set(file.topic.slug, { path, titleEn: file.topic.titleEn });
    }

    if (file.kind === "lesson") {
      const dup = lessonSlugs.get(file.slug);
      if (dup) problems.push({ path, where: "slug", message: `slug "${file.slug}" trùng với file ${dup}` });
      else lessonSlugs.set(file.slug, path);
      checkBlocks(path, file.blocks, problems);
    } else {
      file.items.forEach((item, i) => {
        const key = `${item.type}|${item.headword.toLowerCase()}|${item.pos}`;
        const dup = headwords.get(key);
        if (dup) {
          problems.push({
            path,
            where: `items[${i}]`,
            message: `"${item.headword}" (${item.pos}) đã có trong ${dup}`,
          });
        } else headwords.set(key, path);
        if (item.meta.reviewStatus === "approved" && item.meta.sources.length === 0) {
          problems.push({ path, where: `items[${i}].meta`, message: "nội dung đã duyệt cần ghi nguồn" });
        }
      });
    }
    if (file.kind === "lesson" && file.meta.reviewStatus === "approved" && file.meta.sources.length === 0) {
      problems.push({ path, where: "meta", message: "nội dung đã duyệt cần ghi nguồn" });
    }
  }
  return { files, problems };
}

export function formatProblems(problems: ContentProblem[]): string {
  return problems.map((p) => `✗ ${p.path} › ${p.where}: ${p.message}`).join("\n");
}
