import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Na Vercel, a integração com o Supabase cria POSTGRES_URL (pooler em modo transação).
const raw = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
if (!raw) throw new Error("Defina DATABASE_URL ou POSTGRES_URL (veja .env.example).");
// A URL da integração traz parâmetros extras (ex.: supa=...) que o Postgres não entende.
const u = new URL(raw);
for (const k of [...u.searchParams.keys()]) if (k !== "sslmode") u.searchParams.delete(k);
const url = u.toString();

// Reaproveita a conexão entre recargas no modo dev e entre chamadas na mesma função da Vercel.
const g = globalThis as unknown as { pg?: ReturnType<typeof postgres> };
const client = g.pg ?? postgres(url, { prepare: false, max: 5 });
if (process.env.NODE_ENV !== "production") g.pg = client;

export const db = drizzle(client, { schema });
export { schema };
