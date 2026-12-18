import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { setPlacePublished, updatePlace } from "@/lib/data";
import { fail, json, parseId, readJson, requireAdmin } from "@/lib/server";
import { parsePlace } from "@/lib/validate";

type Ctx = { params: Promise<{ id: string }> };

/** PUT /api/admin/lugares/:id  Edita todos os dados do lugar. */
export async function PUT(req: Request, ctx: Ctx) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const id = parseId((await ctx.params).id);
  const body = await readJson(req);
  if (!id || !body) return fail(400, "Pedido inválido.");
  const parsed = parsePlace(body);
  if (!parsed.ok) return fail(422, "Confira os campos destacados.", parsed.errors);
  const row = await updatePlace(db, id, parsed.data);
  if (!row) return fail(404, "Lugar não encontrado.");
  revalidatePath("/");
  return json({ ok: true, ...row });
}

/** PATCH /api/admin/lugares/:id  { "published": false }  Oculta ou volta a mostrar. */
export async function PATCH(req: Request, ctx: Ctx) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const id = parseId((await ctx.params).id);
  const body = await readJson(req);
  if (!id || typeof body?.published !== "boolean") return fail(400, "Pedido inválido.");
  const row = await setPlacePublished(db, id, body.published);
  if (!row) return fail(404, "Lugar não encontrado.");
  revalidatePath("/");
  return json({ ok: true });
}
