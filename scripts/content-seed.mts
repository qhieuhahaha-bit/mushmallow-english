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
import { buildSeedStatements } from "./lib/seed-sql.mts";

const { raw, unreadable } = loadContentFiles();
const { bundle, problems } = validateContent(raw);
if (unreadable.length || problems.length) {
  console.error([...unreadable, formatProblems(problems)].filter(Boolean).join("\n"));
  console.error("Nội dung chưa hợp lệ, không nạp gì vào database.");
  process.exit(1);
}

const statements = buildSeedStatements(bundle);
const script = `begin;\n${statements.join("\n")}\ncommit;`;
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
  // The Management API refuses bodies over a few MB, so the seed goes in batches,
  // each one a transaction. Batches run in order; a failure stops the rest.
  const LIMIT = 1_500_000;
  const batches: string[][] = [[]];
  let size = 0;
  for (const st of statements) {
    if (size + st.length > LIMIT && batches.at(-1)!.length) {
      batches.push([]);
      size = 0;
    }
    batches.at(-1)!.push(st);
    size += st.length + 1;
  }
  for (const [i, batch] of batches.entries()) {
    const res = await fetch(`https://api.supabase.com/v1/projects/${process.env.SUPABASE_PROJECT_REF}/database/query`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: `begin;\n${batch.join("\n")}\ncommit;` }),
    });
    if (!res.ok) {
      console.error(
        `Nạp lô ${i + 1}/${batches.length} thất bại (HTTP ${res.status}); ${i} lô trước đã nạp, lô này và các lô sau chưa nạp:`,
        (await res.text()).slice(0, 2000),
      );
      process.exitCode = 1;
      break;
    }
    if (i === batches.length - 1) console.log(`Đã nạp ${summary} qua Supabase Management API (${batches.length} lô).`);
  }
} else {
  console.error("Thiếu DATABASE_URL, hoặc SUPABASE_PROJECT_REF và SUPABASE_ACCESS_TOKEN.");
  process.exitCode = 1;
}
