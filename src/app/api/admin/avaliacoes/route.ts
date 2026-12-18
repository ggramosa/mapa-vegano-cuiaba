import { db } from "@/db";
import { adminListReviews } from "@/lib/data";
import { json, requireAdmin } from "@/lib/server";

/** GET /api/admin/avaliacoes  As 200 avaliações mais recentes, inclusive as escondidas. */
export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  return json({ avaliacoes: await adminListReviews(db) });
}
