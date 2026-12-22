/** Parse CSV with quoted fields. Accepts comma, semicolon or tab, since Excel picks one by region. */
export function parseCsv(text) {
  const source = text.replace(/^\uFEFF/, "");
  const header = source.split(/\r?\n/, 1)[0];
  const separator = [",", ";", "\t"].sort((a, b) => header.split(b).length - header.split(a).length)[0];
  const rows = [];
  let row = [""];
  let quoted = false;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char !== '"') row[row.length - 1] += char;
      else if (source[i + 1] === '"') row[row.length - 1] += source[i++];
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === separator) row.push("");
    else if (char === "\n") {
      rows.push(row);
      row = [""];
    } else if (char !== "\r") row[row.length - 1] += char;
  }
  rows.push(row);
  const [names = [], ...body] = rows.filter((r) => r.some((cell) => cell.trim() !== ""));
  // An unquoted comma inside a cell shifts the rest of the row, so stop instead of saving cut-off text.
  body.forEach((cells, i) => {
    if (cells.slice(names.length).some((cell) => cell.trim() !== "")) {
      throw new Error(`Dòng ${i + 2} có nhiều cột hơn dòng tiêu đề. Ô nào chứa dấu phẩy phải đặt trong ngoặc kép.`);
    }
  });
  return body.map((cells) => Object.fromEntries(names.map((name, i) => [name.trim(), (cells[i] ?? "").trim()])));
}

export function toCsv(names, rows) {
  const cell = (value = "") => (/[",\n;]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);
  // The byte order mark makes Excel read the file as UTF-8.
  return (
    "\uFEFF" +
    [names, ...rows.map((row) => names.map((n) => row[n]))].map((r) => r.map(cell).join(",")).join("\n") +
    "\n"
  );
}
