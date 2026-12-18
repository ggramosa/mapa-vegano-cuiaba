import { db } from "@/db";
import { getProfile, saveProfile } from "@/lib/data";
import { fail, json, readJson, requireUser } from "@/lib/server";
import { currentUser } from "@/lib/supabase/server";
import { parseDisplayName } from "@/lib/validate";

/** GET /api/eu  Quem está logado (ou null). */
export async function GET() {
  const user = await currentUser();
  if (!user) return json({ usuario: null });
  const profile = await getProfile(db, user.id);
  return json({ usuario: { email: user.email, nome: profile?.displayName ?? null, admin: user.isAdmin } });
}

/** PUT /api/eu  { "nome": "Maria" }  Nome público usado nas avaliações. */
export async function PUT(req: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const body = await readJson(req);
  const parsed = parseDisplayName(body?.nome);
  if (!parsed.ok) return fail(422, "Confira o nome.", parsed.errors);
  await saveProfile(db, user.id, parsed.data);
  return json({ ok: true, nome: parsed.data });
}
