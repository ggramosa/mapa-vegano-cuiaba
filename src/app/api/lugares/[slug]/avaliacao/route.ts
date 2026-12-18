import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { deleteReview, getPlace, getProfile, saveReview } from "@/lib/data";
import { fail, json, readJson, requireUser } from "@/lib/server";
import { parseReview } from "@/lib/validate";

type Ctx = { params: Promise<{ slug: string }> };

/**
 * PUT /api/lugares/:slug/avaliacao  { "rating": 5, "comment": "..." }
 * Cria ou edita a avaliação de quem está logado. Cada pessoa tem uma avaliação por lugar.
 */
export async function PUT(req: Request, ctx: Ctx) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const place = await getPlace(db, (await ctx.params).slug);
  if (!place) return fail(404, "Lugar não encontrado.");
  if (!(await getProfile(db, user.id))) return fail(409, "Escolha antes o nome que aparece nas avaliações.");

  const body = await readJson(req);
  if (!body) return fail(400, "Envie os dados em JSON.");
  const parsed = parseReview(body);
  if (!parsed.ok) return fail(422, "Confira a avaliação.", parsed.errors);

  const saved = await saveReview(db, place.id, user.id, parsed.data);
  revalidatePath("/");
  return json({ ok: true, id: saved.id, emModeracao: saved.hidden });
}

/** DELETE /api/lugares/:slug/avaliacao  Apaga a avaliação de quem está logado. */
export async function DELETE(_req: Request, ctx: Ctx) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const place = await getPlace(db, (await ctx.params).slug);
  if (!place) return fail(404, "Lugar não encontrado.");
  if (!(await deleteReview(db, place.id, user.id))) return fail(404, "Você ainda não avaliou este lugar.");
  revalidatePath("/");
  return json({ ok: true });
}
