import "server-only";
import { NextResponse } from "next/server";
import { currentUser, type SessionUser } from "./supabase/server";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (status: number, error: string, fields?: Record<string, string>) =>
  NextResponse.json({ error, ...(fields ? { fields } : {}) }, { status });

/** Devolve a pessoa logada ou a resposta 401 pronta. */
export async function requireUser(): Promise<SessionUser | Response> {
  return (await currentUser()) ?? fail(401, "Entre com seu e-mail para continuar.");
}

/** Segunda verificação do admin, além do proxy: cada rota de admin confere a sessão. */
export async function requireAdmin(): Promise<SessionUser | Response> {
  const u = await currentUser();
  return u?.isAdmin ? u : fail(401, "Faça login como admin para continuar.");
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

export const parseId = (s: string) => (/^\d{1,9}$/.test(s) ? Number(s) : null);
