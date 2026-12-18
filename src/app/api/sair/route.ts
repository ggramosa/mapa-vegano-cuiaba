import { supabaseServer } from "@/lib/supabase/server";
import { json } from "@/lib/server";

/** POST /api/sair  Encerra a sessão. */
export async function POST() {
  await (await supabaseServer()).auth.signOut();
  return json({ ok: true });
}
