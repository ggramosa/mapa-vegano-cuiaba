import type { Metadata } from "next";
import { Topbar } from "../topbar";
import { Admin } from "./admin";

export const metadata: Metadata = { title: "Painel", robots: { index: false } };

export default function AdminPage() {
  return (
    <>
      <Topbar />
      <main className="page wide">
        <h1>Painel</h1>
        <p className="lead">Sugestões do público, moderação de avaliações e cadastro de lugares.</p>
        <Admin />
      </main>
    </>
  );
}
