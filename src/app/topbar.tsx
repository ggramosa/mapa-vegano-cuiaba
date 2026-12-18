"use client";

import Link from "next/link";
import { here, loginHref, useUser } from "./user";

export function Topbar() {
  const { user, loading, refresh } = useUser();

  async function signOut() {
    await fetch("/api/sair", { method: "POST" });
    await refresh();
  }

  return (
    <header className="topbar">
      <Link href="/" className="brand">
        <span className="brand-name">Guia Vegano</span>
        <span className="brand-city">Cuiabá · MT</span>
      </Link>
      <nav aria-label="Principal">
        <Link href="/sugerir" className="toplink">Sugerir lugar</Link>
        {user?.admin && <Link href="/admin" className="toplink">Painel</Link>}
        {!loading && !user && (
          <Link href={loginHref(here())} className="toplink boxed" onClick={(e) => { (e.currentTarget as HTMLAnchorElement).href = loginHref(here()); }}>
            Entrar
          </Link>
        )}
        {user && (
          <button className="toplink" onClick={signOut} title={user.email}>
            Sair{user.nome ? ` (${user.nome.split(" ")[0]})` : ""}
          </button>
        )}
      </nav>
    </header>
  );
}
