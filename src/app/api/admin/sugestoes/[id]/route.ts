import { db } from "@/db";
import { rejectSuggestion } from "@/lib/data";
import { fail, json, parseId, requireAdmin } from "@/lib/server";

type Ctx = { params: Promise<{ id: string }> };

/** DELETE /api/admin/sugestoes/:id  Recusa a sugestão (ela fica no histórico como recusada). */
export async function DELETE(_req: Request, ctx: Ctx) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const id = parseId((await ctx.params).id);
  if (!id || !(await rejectSuggestion(db, id))) return fail(404, "Sugestão não encontrada.");
  return json({ ok: true });
}
