import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAdminEmail, SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

/**
 * Renova a sessão do Supabase em toda navegação e protege o painel e a API de admin:
 * nessas rotas só entra quem está logado com um e-mail de ADMIN_EMAILS.
 */
export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll(list, headers) {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => res.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const { pathname } = req.nextUrl;
  const adminArea = pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
  if (!adminArea || isAdminEmail(data?.claims?.email)) return res;

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Faça login como admin para continuar." }, { status: 401 });
  }
  const login = new URL("/entrar", req.url);
  login.searchParams.set("voltar", pathname);
  return NextResponse.redirect(login);
}

export const config = {
  // Tudo, menos arquivos estáticos e imagens.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:png|jpg|svg|webp)$).*)"],
};
