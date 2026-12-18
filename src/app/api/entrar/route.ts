import { safeNext } from "@/lib/supabase/config";
import { supabaseServer } from "@/lib/supabase/server";
import { fail, json, readJson } from "@/lib/server";

/**
 * POST /api/entrar  { "email": "...", "voltar": "/?lugar=raposa-vegana" }
 * Envia o link de entrada (sem senha). Quem entra pela primeira vez ganha uma conta.
 */
export async function POST(req: Request) {
  const body = await readJson(req);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    return fail(422, "Confira o e-mail.", { email: "E-mail inválido." });
  }
  const callback = new URL("/auth/callback", req.url);
  callback.searchParams.set("voltar", safeNext(body?.voltar));

  const { error } = await (await supabaseServer()).auth.signInWithOtp({
    email,
    options: { emailRedirectTo: callback.toString(), shouldCreateUser: true },
  });
  if (error) {
    console.error("Falha ao enviar link de entrada:", error.message);
    // O Supabase limita os envios por hora; avisamos sem dar detalhes internos.
    return fail(error.status === 429 ? 429 : 502, "Não foi possível enviar o link agora. Tente de novo em alguns minutos.");
  }
  return json({ ok: true });
}
