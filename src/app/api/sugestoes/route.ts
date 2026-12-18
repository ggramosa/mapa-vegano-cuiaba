import { db } from "@/db";
import { createSuggestion, getProfile, SUGGESTIONS_PER_DAY } from "@/lib/data";
import { fail, json, readJson, requireUser } from "@/lib/server";
import { parseSuggestion } from "@/lib/validate";

/** POST /api/sugestoes  Sugere um lugar novo. Exige login; entra no mapa só depois da revisão. */
export async function POST(req: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  if (!(await getProfile(db, user.id))) return fail(409, "Escolha antes o seu nome público.");
  const body = await readJson(req);
  if (!body) return fail(400, "Envie os dados em JSON.");
  const parsed = parseSuggestion(body);
  if (!parsed.ok) return fail(422, "Confira os campos destacados.", parsed.errors);
  const row = await createSuggestion(db, user.id, parsed.data);
  if (!row) return fail(429, `Você já mandou ${SUGGESTIONS_PER_DAY} sugestões hoje. Tente de novo amanhã.`);
  return json({ ok: true, id: row.id }, 201);
}
