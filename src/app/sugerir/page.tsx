import type { Metadata } from "next";
import { Topbar } from "../topbar";
import { SuggestForm } from "./form";

export const metadata: Metadata = { title: "Sugerir um lugar" };

export default function SuggestPage() {
  return (
    <>
      <Topbar />
      <main className="page">
        <h1>Sugerir um lugar</h1>
        <p className="lead">
          Conhece um restaurante, lanchonete ou loja em Cuiabá com opção vegana que não está no mapa?
          Conte aqui. A gente confere e, se estiver tudo certo, coloca no mapa.
        </p>
        <div className="card">
          <SuggestForm />
        </div>
      </main>
    </>
  );
}
