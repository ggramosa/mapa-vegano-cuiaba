// Aplica as migrações do Drizzle (os lugares iniciais entram pela migração 0002_lugares).
// Roda antes do build na Vercel (npm run build) e pode ser rodado à mão: npm run db:migrate
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

// Migrações usam a conexão direta (sem pooler) quando ela existe.
const raw =
  process.env.POSTGRES_URL_NON_POOLING ?? process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
if (!raw) {
  console.log("Nenhuma URL de banco definida: pulando migrações.");
  process.exit(0);
}

const u = new URL(raw);
for (const k of [...u.searchParams.keys()]) if (k !== "sslmode") u.searchParams.delete(k);
const sql = postgres(u.toString(), { max: 1, prepare: false, onnotice: () => {} });
try {
  await migrate(drizzle(sql), { migrationsFolder: "drizzle" });
  const [{ n }] = await sql`select count(*)::int as n from places`;
  console.log(`Migrações em dia (${n} lugares no banco).`);
} finally {
  await sql.end();
}
