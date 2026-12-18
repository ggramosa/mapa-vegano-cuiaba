import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { adminListPlaces, createPlace } from "@/lib/data";
import { fail, json, parseId, readJson, requireAdmin } from "@/lib/server";
import { parsePlace } from "@/lib/validate";

/** GET /api/admin/lugares  Todos os lugares, inclusive os ocultos. */
export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  return json({ lugares: await adminListPlaces(db) });
}

/** POST /api/admin/lugares  Cadastra um lugar. Com "sugestao": id, marca a sugestão como aprovada. */
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const body = await readJson(req);
  if (!body) return fail(400, "Envie os dados em JSON.");
  const parsed = parsePlace(body);
  if (!parsed.ok) return fail(422, "Confira os campos destacados.", parsed.errors);
  const suggestionId = body.sugestao === undefined ? undefined : parseId(String(body.sugestao)) ?? undefined;
  try {
    const row = await createPlace(db, parsed.data, suggestionId);
    revalidatePath("/");
    return json({ ok: true, ...row }, 201);
  } catch (e) {
    if ((e as { cause?: { code?: string } }).cause?.code === "23505") {
      return fail(409, "Já existe um lugar com esse endereço de página.", { slug: "Escolha outro." });
    }
    throw e;
  }
}
