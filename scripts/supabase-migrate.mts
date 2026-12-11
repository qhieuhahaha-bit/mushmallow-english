/**
 * npm run db:migrate:api
 * Applies new files in supabase/migrations through the Supabase Management
 * API (HTTPS only, for environments that cannot open a Postgres connection).
 * Records them in supabase_migrations.schema_migrations, the same table the
 * Supabase CLI uses, so `supabase db push` agrees about what is applied.
 *
 * Needs SUPABASE_PROJECT_REF and SUPABASE_ACCESS_TOKEN.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ref = process.env.SUPABASE_PROJECT_REF;
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!ref || !token) {
  console.error("Thiếu SUPABASE_PROJECT_REF hoặc SUPABASE_ACCESS_TOKEN.");
  process.exit(1);
}

async function query<T = Record<string, unknown>>(sql: string): Promise<T[]> {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: sql }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 2000)}`);
  return (await res.json()) as T[];
}

const dir = join(import.meta.dirname, "..", "supabase", "migrations");
await query(`create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);`);
const applied = new Set(
  (await query<{ version: string }>("select version from supabase_migrations.schema_migrations")).map((r) => r.version),
);

let count = 0;
for (const file of readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()) {
  const [version, ...rest] = file.replace(/\.sql$/, "").split("_");
  if (applied.has(version)) continue;
  const sql = readFileSync(join(dir, file), "utf8");
  const tag = "$migration_body$";
  if (sql.includes(tag)) throw new Error(`${file} chứa ${tag}`);
  await query(`begin;
${sql}
;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('${version}', '${rest.join("_")}', array[${tag}${sql}${tag}]);
commit;`);
  console.log(`đã áp dụng ${file}`);
  count += 1;
}
console.log(count ? `Xong: ${count} migration mới.` : "Database đã ở phiên bản mới nhất.");
