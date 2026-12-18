"use client";

import { useState } from "react";
import { CATEGORIES, LEVELS, type Category, type Level } from "@/lib/places";

export type PlaceDraft = {
  slug: string; name: string; category: Category; level: Level; description: string; highlight: string;
  address: string | null; neighborhood: string | null; lat: number | null; lng: number | null;
  phone: string | null; instagram: string | null; website: string | null; source: string;
};

type Props = {
  initial: Partial<PlaceDraft>;
  id?: number;
  suggestion?: number;
  onDone: () => void;
  onCancel: () => void;
};

const FIELDS: { key: string; label: string; hint?: string; long?: boolean }[] = [
  { key: "name", label: "Nome" },
  { key: "description", label: "Descrição", hint: "Uma ou duas frases sobre o lugar (10 a 300 caracteres).", long: true },
  { key: "highlight", label: "Destaque vegano", hint: "Aparece na lista. Ex.: \"Hambúrguer vegano\" ou \"Tudo é vegano\"." },
  { key: "address", label: "Endereço" },
  { key: "neighborhood", label: "Bairro" },
  { key: "location", label: "Localização", hint: "Cole o link do lugar no Google Maps ou escreva \"-15.59, -56.09\". Deixe em branco se só faz entrega." },
  { key: "phone", label: "Telefone" },
  { key: "instagram", label: "Instagram" },
  { key: "website", label: "Site" },
  { key: "source", label: "Fonte", hint: "Link onde você conferiu que o lugar existe e tem opção vegana." },
  { key: "slug", label: "Endereço da página", hint: "Gerado do nome se ficar em branco." },
];

export function PlaceForm({ initial, id, suggestion, onDone, onCancel }: Props) {
  const [f, setF] = useState<Record<string, string>>(() => ({
    name: initial.name ?? "",
    category: initial.category ?? "",
    level: initial.level ?? "",
    description: initial.description ?? "",
    highlight: initial.highlight ?? "",
    address: initial.address ?? "",
    neighborhood: initial.neighborhood ?? "",
    location: initial.lat != null && initial.lng != null ? `${initial.lat}, ${initial.lng}` : "",
    phone: initial.phone ?? "",
    instagram: initial.instagram ?? "",
    website: initial.website ?? "",
    source: initial.source ?? "",
    slug: initial.slug ?? "",
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setErrors({});
    const r = await fetch(id ? `/api/admin/lugares/${id}` : "/api/admin/lugares", {
      method: id ? "PUT" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...f, ...(suggestion ? { sugestao: suggestion } : {}) }),
    });
    setSending(false);
    if (r.ok) return onDone();
    const data = await r.json().catch(() => ({}));
    setErrors(data.fields ?? { form: data.error ?? "Erro ao salvar." });
  }

  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>{id ? `Editar ${initial.name}` : suggestion ? "Publicar sugestão" : "Cadastrar lugar"}</h2>
      <form className="form" onSubmit={submit} noValidate>
        <div className="row2">
          <div className="field">
            <label htmlFor="category">Tipo</label>
            <select id="category" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
              <option value="">Escolha</option>
              {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            {errors.category && <span className="err">{errors.category}</span>}
          </div>
          <div className="field">
            <label htmlFor="level">Quanto é vegano</label>
            <select id="level" value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })}>
              <option value="">Escolha</option>
              {Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            {errors.level && <span className="err">{errors.level}</span>}
          </div>
        </div>
        {FIELDS.map(({ key, label, hint, long }) => (
          <div className="field" key={key}>
            <label htmlFor={key}>{label}</label>
            {long ? (
              <textarea id={key} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />
            ) : (
              <input id={key} type="text" value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />
            )}
            {hint && <span className="hint">{hint}</span>}
            {errors[key] && <span className="err">{errors[key]}</span>}
          </div>
        ))}
        {errors.form && <div className="notice bad">{errors.form}</div>}
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" disabled={sending}>{sending ? "Salvando…" : "Salvar"}</button>
          <button type="button" className="btn ghost" onClick={onCancel}>Cancelar</button>
        </div>
      </form>
    </div>
  );
}
