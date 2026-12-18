"use client";

import { useCallback, useEffect, useState } from "react";
import { CATEGORIES, LEVELS, type Category, type Level } from "@/lib/places";
import { Stars } from "../stars";
import { PlaceForm, type PlaceDraft } from "./place-form";

type Suggestion = {
  id: number; name: string; category: Category; level: Level; address: string; link: string | null;
  note: string; status: "pendente" | "aprovada" | "recusada"; createdAt: string; author: string;
};
type AdminReview = {
  id: number; rating: number; comment: string; hidden: boolean; createdAt: string; author: string; place: string; slug: string;
};
type AdminPlace = PlaceDraft & { id: number; published: boolean; rating: number | null; reviewCount: number };

type Tab = "sugestoes" | "avaliacoes" | "lugares";
const fmt = (s: string) => new Date(s).toLocaleDateString("pt-BR");

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, headers: { "content-type": "application/json" }, cache: "no-store" });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Erro");
  return r.json();
}

export function Admin() {
  const [tab, setTab] = useState<Tab>("sugestoes");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [places, setPlaces] = useState<AdminPlace[]>([]);
  const [editing, setEditing] = useState<{ draft: Partial<PlaceDraft>; id?: number; suggestion?: number } | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [s, r, p] = await Promise.all([
        api<{ sugestoes: Suggestion[] }>("/api/admin/sugestoes"),
        api<{ avaliacoes: AdminReview[] }>("/api/admin/avaliacoes"),
        api<{ lugares: AdminPlace[] }>("/api/admin/lugares"),
      ]);
      setSuggestions(s.sugestoes);
      setReviews(r.avaliacoes);
      setPlaces(p.lugares);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const pending = suggestions.filter((s) => s.status === "pendente").length;

  if (editing) {
    return (
      <PlaceForm
        initial={editing.draft}
        id={editing.id}
        suggestion={editing.suggestion}
        onDone={async () => { setEditing(null); await load(); }}
        onCancel={() => setEditing(null)}
      />
    );
  }

  return (
    <>
      {error && <div className="notice bad" style={{ marginBottom: 16 }}>{error}</div>}
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "sugestoes"} onClick={() => setTab("sugestoes")}>
          Sugestões{pending > 0 && <span className="badge">{pending}</span>}
        </button>
        <button role="tab" aria-selected={tab === "avaliacoes"} onClick={() => setTab("avaliacoes")}>Avaliações</button>
        <button role="tab" aria-selected={tab === "lugares"} onClick={() => setTab("lugares")}>Lugares ({places.length})</button>
      </div>

      {tab === "sugestoes" && (
        suggestions.length === 0 ? <p className="muted">Nenhuma sugestão ainda.</p> : (
          <table className="table">
            <thead><tr><th>Lugar</th><th>Detalhes</th><th>Enviada</th><th /></tr></thead>
            <tbody>
              {suggestions.map((s) => (
                <tr key={s.id} className={s.status !== "pendente" ? "off" : ""}>
                  <td>
                    <strong>{s.name}</strong>
                    <div className="muted">{CATEGORIES[s.category]} · {LEVELS[s.level].short}</div>
                  </td>
                  <td>
                    {s.address && <div>{s.address}</div>}
                    {s.link && <div><a href={s.link} target="_blank" rel="noopener noreferrer">{s.link}</a></div>}
                    {s.note && <div className="muted" style={{ whiteSpace: "pre-line" }}>{s.note}</div>}
                  </td>
                  <td>{fmt(s.createdAt)}<div className="muted">por {s.author}</div></td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {s.status === "pendente" ? (
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          className="btn small"
                          onClick={() => setEditing({
                            suggestion: s.id,
                            draft: { name: s.name, category: s.category, level: s.level, address: s.address, source: s.link ?? "" },
                          })}
                        >
                          Conferir e publicar
                        </button>
                        <button
                          className="btn small danger"
                          onClick={async () => { await api(`/api/admin/sugestoes/${s.id}`, { method: "DELETE" }); load(); }}
                        >
                          Recusar
                        </button>
                      </div>
                    ) : (
                      <span className="muted">{s.status}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}

      {tab === "avaliacoes" && (
        reviews.length === 0 ? <p className="muted">Nenhuma avaliação ainda.</p> : (
          <table className="table">
            <thead><tr><th>Lugar</th><th>Avaliação</th><th>Quem</th><th /></tr></thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r.id} className={r.hidden ? "off" : ""}>
                  <td><a href={`/?lugar=${r.slug}`}>{r.place}</a></td>
                  <td><Stars value={r.rating} />{r.comment && <div style={{ whiteSpace: "pre-line" }}>{r.comment}</div>}</td>
                  <td>{r.author}<div className="muted">{fmt(r.createdAt)}</div></td>
                  <td>
                    <button
                      className={`btn small ${r.hidden ? "ghost" : "danger"}`}
                      onClick={async () => {
                        await api(`/api/admin/avaliacoes/${r.id}`, { method: "PATCH", body: JSON.stringify({ hidden: !r.hidden }) });
                        load();
                      }}
                    >
                      {r.hidden ? "Mostrar" : "Esconder"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}

      {tab === "lugares" && (
        <div className="stack">
          <div><button className="btn" onClick={() => setEditing({ draft: {} })}>Cadastrar lugar</button></div>
          <table className="table">
            <thead><tr><th>Lugar</th><th>Tipo</th><th>Nota</th><th /></tr></thead>
            <tbody>
              {places.map((p) => (
                <tr key={p.id} className={p.published ? "" : "off"}>
                  <td><strong>{p.name}</strong><div className="muted">{p.neighborhood ?? "Só delivery"}{p.published ? "" : " · oculto"}</div></td>
                  <td>{CATEGORIES[p.category]}<div className="muted">{LEVELS[p.level].short}</div></td>
                  <td>{p.reviewCount ? `${p.rating?.toLocaleString("pt-BR")} (${p.reviewCount})` : "–"}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button className="btn small ghost" onClick={() => setEditing({ id: p.id, draft: p })}>Editar</button>
                      <button
                        className="btn small ghost"
                        onClick={async () => {
                          await api(`/api/admin/lugares/${p.id}`, { method: "PATCH", body: JSON.stringify({ published: !p.published }) });
                          load();
                        }}
                      >
                        {p.published ? "Ocultar" : "Publicar"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
