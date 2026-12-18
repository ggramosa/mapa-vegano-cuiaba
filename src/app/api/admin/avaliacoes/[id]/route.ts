import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { setReviewHidden } from "@/lib/data";
import { fail, json, parseId, readJson, requireAdmin } from "@/lib/server";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/admin/avaliacoes/:id  { "hidden": true }  Esconde ou mostra uma avaliação. */
export async function PATCH(req: Request, ctx: Ctx) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const id = parseId((await ctx.params).id);
  const body = await readJson(req);
  if (!id || typeof body?.hidden !== "boolean") return fail(400, "Pedido inválido.");
  if (!(await setReviewHidden(db, id, body.hidden))) return fail(404, "Avaliação não encontrada.");
  revalidatePath("/");
  return json({ ok: true });
}
