// A integração Supabase + Vercel cria NEXT_PUBLIC_SUPABASE_ANON_KEY; projetos novos usam a chave "publishable".
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/** Só os e-mails listados em ADMIN_EMAILS (separados por vírgula) entram no painel. */
export function isAdminEmail(email: unknown) {
  if (typeof email !== "string") return false;
  const allowed = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return allowed.includes(email.toLowerCase());
}

/** Só aceita caminhos internos depois do login, para o link do e-mail não levar a outro site. */
export function safeNext(v: unknown) {
  return typeof v === "string" && /^\/(?![/\\])/.test(v) ? v : "/";
}
