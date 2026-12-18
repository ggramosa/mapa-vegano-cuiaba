import type { Metadata } from "next";
import { Suspense } from "react";
import { Topbar } from "../topbar";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <>
      <Topbar />
      <main className="page">
        <h1>Entrar</h1>
        <p className="lead">
          Sem senha: mandamos um link para o seu e-mail. Com a conta você avalia lugares e sugere novos.
        </p>
        <div className="card">
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </main>
    </>
  );
}
