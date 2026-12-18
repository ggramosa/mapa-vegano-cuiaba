"use client";

import Link from "next/link";
import { useState } from "react";
import { CATEGORIES, LEVELS, type Category, type Level } from "@/lib/places";
import { loginHref, useUser } from "../user";

const empty = { name: "", category: "" as Category | "", level: "" as Level | "", address: "", link: "", note: "", nome: "" };

export function SuggestForm() {
  const { user, loading, refresh } = useUser();
  const [f, setF] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((v) => ({ ...v, [k]: e.target.value }));

  if (loading) return <p className="muted">Carregando…</p>;
  if (!user) {
    return (
      <p style={{ margin: 0 }}>
        Para sugerir, <Link href={loginHref("/sugerir")}>entre com seu e-mail</Link>. Assim a gente consegue evitar spam.
      </p>
    );
  }
  if (state === "sent") {
    return (
      <div className="stack">
        <div className="notice" role="status">Obrigada! Sua sugestão chegou e vai ser conferida.</div>
        <div><button className="btn ghost" onClick={() => { setF(empty); setState("idle"); }}>Sugerir outro lugar</button></div>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setErrors({});
    try {
      if (!user?.nome) {
        const r = await fetch("/api/eu", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ nome: f.nome }) });
        if (!r.ok) { setErrors((await r.json()).fields ?? {}); setState("idle"); return; }
        await refresh();
      }
      const r = await fetch("/api/sugestoes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(f),
      });
      const data = await r.json();
      if (!r.ok) { setErrors(data.fields ?? { form: data.error }); setState("idle"); return; }
      setState("sent");
    } catch {
      setErrors({ form: "Sem conexão. Tente de novo." });
      setState("idle");
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="name">Nome do lugar</label>
        <input id="name" type="text" value={f.name} onChange={set("name")} maxLength={80} />
        {errors.name && <span className="err">{errors.name}</span>}
      </div>
      <div className="row2">
        <div className="field">
          <label htmlFor="category">Tipo</label>
          <select id="category" value={f.category} onChange={set("category")}>
            <option value="">Escolha</option>
            {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          {errors.category && <span className="err">{errors.category}</span>}
        </div>
        <div className="field">
          <label htmlFor="level">Quanto é vegano</label>
          <select id="level" value={f.level} onChange={set("level")}>
            <option value="">Escolha</option>
            {Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          {errors.level && <span className="err">{errors.level}</span>}
        </div>
      </div>
      <div className="field">
        <label htmlFor="address">Endereço</label>
        <input id="address" type="text" value={f.address} onChange={set("address")} maxLength={160} placeholder="Rua, número e bairro" />
        <span className="hint">Se só faz entrega, pode deixar em branco.</span>
        {errors.address && <span className="err">{errors.address}</span>}
      </div>
      <div className="field">
        <label htmlFor="link">Instagram, site ou link do Google Maps</label>
        <input id="link" type="text" value={f.link} onChange={set("link")} placeholder="@lugar ou https://…" />
        {errors.link && <span className="err">{errors.link}</span>}
      </div>
      <div className="field">
        <label htmlFor="note">O que tem de vegano lá?</label>
        <textarea id="note" value={f.note} onChange={set("note")} maxLength={1000} />
        {errors.note && <span className="err">{errors.note}</span>}
      </div>
      {!user.nome && (
        <div className="field">
          <label htmlFor="nome">Seu nome</label>
          <input id="nome" type="text" value={f.nome} onChange={set("nome")} maxLength={40} autoComplete="given-name" />
          <span className="hint">É o nome que aparece nas suas avaliações.</span>
          {errors.displayName && <span className="err">{errors.displayName}</span>}
        </div>
      )}
      {errors.form && <div className="notice bad" role="alert">{errors.form}</div>}
      <div><button className="btn" disabled={state === "sending"}>{state === "sending" ? "Enviando…" : "Enviar sugestão"}</button></div>
    </form>
  );
}
