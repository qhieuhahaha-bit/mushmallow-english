/**
 * npm run content:seed
 * Upserts everything in content/ into the database in one transaction.
 * Safe to run repeatedly: rows are matched by slug / headword / question key.
 *
 * Target, first match wins:
 *  - DATABASE_URL: a Postgres connection string (local, or Supabase Session pooler);
 *  - SUPABASE_PROJECT_REF + SUPABASE_ACCESS_TOKEN: the Supabase Management API.
 * Add --print to write the SQL to stdout instead.
 */
import pg from "pg";

import { formatProblems, validateContent } from "../src/lib/content/validate";
import { loadContentFiles } from "./lib/load-content.mts";
import { buildSeedSql } from "./lib/seed-sql.mts";

const { raw, unreadable } = loadContentFiles();
const { bundle, problems } = validateContent(raw);
if (unreadable.length || problems.length) {
  console.error([...unreadable, formatProblems(problems)].filter(Boolean).join("\n"));
  console.error("Nội dung chưa hợp lệ, không nạp gì vào database.");
  process.exit(1);
}

const script = `begin;\n${buildSeedSql(bundle)}\ncommit;`;
const summary = `${bundle.lessons.length} bài học, ${bundle.vocabulary.reduce((n, f) => n + f.items.length, 0)} mục từ, ${bundle.exercises.reduce((n, e) => n + e.questions.length, 0)} câu bài tập`;

if (process.argv.includes("--print")) {
  process.stdout.write(script + "\n");
} else if (process.env.DATABASE_URL) {
  const url = process.env.DATABASE_URL;
  const local = /@(localhost|127\.0\.0\.1)[:/]|[?&]host=\//.test(url);
  const client = new pg.Client({ connectionString: url, ssl: local ? undefined : { rejectUnauthorized: false } });
  await client.connect();
  try {
    await client.query(script);
    console.log(`Đã nạp ${summary}.`);
  } catch (error) {
    await client.query("rollback").catch(() => {});
    console.error("Nạp dữ liệu thất bại, đã hoàn tác toàn bộ:", (error as Error).message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
} else if (process.env.SUPABASE_PROJECT_REF && process.env.SUPABASE_ACCESS_TOKEN) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${process.env.SUPABASE_PROJECT_REF}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: script }),
  });
  if (!res.ok) {
    console.error(`Nạp dữ liệu thất bại (HTTP ${res.status}), không có thay đổi nào:`, (await res.text()).slice(0, 2000));
    process.exitCode = 1;
  } else console.log(`Đã nạp ${summary} qua Supabase Management API.`);
} else {
  console.error("Thiếu DATABASE_URL, hoặc SUPABASE_PROJECT_REF và SUPABASE_ACCESS_TOKEN.");
  process.exitCode = 1;
}
