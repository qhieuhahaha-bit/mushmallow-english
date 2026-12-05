/** In-page anchor for a word card: "boarding school" → "word-boarding-school". */
export function wordAnchor(headword: string, prefix = "word") {
  const slug = headword
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${prefix}-${slug}`;
}
