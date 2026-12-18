import { db } from "@/db";
import { getPlace, listReviews } from "@/lib/data";
import { fail, json } from "@/lib/server";
import { currentUser } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ slug: string }> };

/** GET /api/lugares/:slug  O lugar e as avaliações visíveis. */
export async function GET(_req: Request, ctx: Ctx) {
  const { slug } = await ctx.params;
  const place = await getPlace(db, slug);
  if (!place) return fail(404, "Lugar não encontrado.");
  const user = await currentUser();
  return json({ lugar: place, avaliacoes: await listReviews(db, place.id, user?.id) });
}
