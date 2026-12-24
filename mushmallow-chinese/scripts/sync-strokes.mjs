// Copies stroke data for every character used in src/data into public/strokes,
// so the app never depends on a CDN. Runs automatically before `dev` and `build`.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, "node_modules/hanzi-writer-data");
const target = path.join(root, "public/strokes");

const text = readdirSync(path.join(root, "src/data"), { recursive: true })
  .filter((file) => file.endsWith(".ts") || file.endsWith(".json"))
  .map((file) => readFileSync(path.join(root, "src/data", file), "utf8"))
  .join("");
const characters = [...new Set(text.match(/\p{Script=Han}/gu))];

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
// The licence requires its text to travel with the data.
copyFileSync(path.join(source, "ARPHICPL.TXT"), path.join(target, "LICENSE.txt"));
const missing = characters.filter((char) => {
  const file = path.join(source, `${char}.json`);
  if (!existsSync(file)) return true;
  copyFileSync(file, path.join(target, `${char.codePointAt(0).toString(16)}.json`));
  return false;
});
console.log(`Stroke data: ${characters.length - missing.length} characters.`);
if (missing.length > 0) console.log(`No stroke data for: ${missing.join(" ")}`);
