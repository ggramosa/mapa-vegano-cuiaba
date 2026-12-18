import { NextResponse } from "next/server";
import { safeNext } from "@/lib/supabase/config";
import { supabaseServer } from "@/lib/supabase/server";

/** O link do e-mail volta para cá com um código, que vira a sessão. Depois, volta para onde a pessoa estava. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("voltar"));
  if (code) {
    const { error } = await (await supabaseServer()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL("/entrar?erro=link", url.origin));
}
