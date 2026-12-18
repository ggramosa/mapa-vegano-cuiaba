"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

export function LoginForm() {
  const params = useSearchParams();
  const failed = params.get("erro") === "link";
  const voltar = params.get("voltar") ?? "/";
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const r = await fetch("/api/entrar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, voltar }),
      });
      if (!r.ok) {
        setError((await r.json()).error ?? "Não foi possível enviar o link.");
        setState("idle");
        return;
      }
      setState("sent");
    } catch {
      setError("Sem conexão. Tente de novo.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="notice" role="status">
        Enviamos um link para <strong>{email}</strong>. Abra o e-mail neste mesmo navegador e clique em entrar.
        Se não chegar em alguns minutos, olhe a caixa de spam.
      </div>
    );
  }

  return (
    <form className="form" onSubmit={submit}>
      {failed && <div className="notice bad" role="alert">O link expirou ou já foi usado. Peça um novo.</div>}
      <div className="field">
        <label htmlFor="email">E-mail</label>
        <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      {error && <div className="notice bad" role="alert">{error}</div>}
      <div>
        <button className="btn" disabled={state === "sending"}>{state === "sending" ? "Enviando…" : "Receber link de entrada"}</button>
      </div>
    </form>
  );
}
