import { join } from "node:path";

import { loadContentFiles as load } from "../../src/lib/content/load";

export const CONTENT_DIR = join(import.meta.dirname, "..", "..", "content");

export function loadContentFiles(root = CONTENT_DIR) {
  return load(root);
}
