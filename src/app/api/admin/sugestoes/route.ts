import { db } from "@/db";
import { adminListSuggestions } from "@/lib/data";
import { json, requireAdmin } from "@/lib/server";

/** GET /api/admin/sugestoes  Sugestões, as pendentes primeiro. */
export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  return json({ sugestoes: await adminListSuggestions(db) });
}
