import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isAdminEmail, SUPABASE_KEY, SUPABASE_URL } from "./config";

export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Chamado de um Server Component: o proxy já renova a sessão.
        }
      },
    },
  });
}

export type SessionUser = { id: string; email: string; isAdmin: boolean };

/** Quem está logado. A assinatura do token é verificada pelo Supabase (getClaims). */
export async function currentUser(): Promise<SessionUser | null> {
  const { data } = await (await supabaseServer()).auth.getClaims();
  const c = data?.claims;
  if (!c?.sub || typeof c.email !== "string") return null;
  return { id: c.sub, email: c.email, isAdmin: isAdminEmail(c.email) };
}
