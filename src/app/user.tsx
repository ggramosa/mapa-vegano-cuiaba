"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type User = { email: string; nome: string | null; admin: boolean };
type Ctx = { user: User | null; loading: boolean; refresh: () => Promise<void> };

const UserContext = createContext<Ctx>({ user: null, loading: true, refresh: async () => {} });

/** A página é estática; quem está logado é descoberto no navegador, por /api/eu. */
export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/eu", { cache: "no-store" });
      setUser(r.ok ? (await r.json()).usuario : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return <UserContext.Provider value={{ user, loading, refresh }}>{children}</UserContext.Provider>;
}

export const useUser = () => useContext(UserContext);

/** Caminho atual, para voltar a ele depois do login. */
export const here = () => (typeof window === "undefined" ? "/" : window.location.pathname + window.location.search);
export const loginHref = (voltar: string) => `/entrar?voltar=${encodeURIComponent(voltar)}`;
