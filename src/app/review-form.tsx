"use client";

import { useState } from "react";
import type { Review } from "./place-detail";
import { useUser } from "./user";

const LABELS = ["", "Ruim", "Fraco", "Bom", "Muito bom", "Excelente"];

type Props = {
  slug: string;
  current: Review | null;
  onSaved: () => void;
  onCancel?: () => void;
};

export function ReviewForm({ slug, current, onSaved, onCancel }: Props) {
  const { user, refresh } = useUser();
  const [rating, setRating] = useState(current?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState(current?.comment ?? "");
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  const needsName = !user?.nome;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return setErrors({ rating: "Escolha de 1 a 5 estrelas." });
    setSending(true);
    setErrors({});
    try {
      if (needsName) {
        const r = await fetch("/api/eu", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ nome: name }),
        });
        if (!r.ok) { setErrors((await r.json()).fields ?? { displayName: "Confira o nome." }); return; }
        await refresh();
      }
      const r = await fetch(`/api/lugares/${slug}/avaliacao`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      const data = await r.json();
      if (!r.ok) { setErrors(data.fields ?? { form: data.error }); return; }
      onSaved();
    } catch {
      setErrors({ form: "Sem conexão. Tente de novo." });
    } finally {
      setSending(false);
    }
  }

  const shown = hover || rating;

  return (
    <form className="form" onSubmit={submit} style={{ marginTop: 8 }}>
      <div className="field">
        <span id="nota-label" style={{ fontWeight: 600, fontSize: 13 }}>{current ? "Editar sua nota" : "Sua nota"}</span>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div className="star-input" role="radiogroup" aria-labelledby="nota-label" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} ${n === 1 ? "estrela" : "estrelas"}: ${LABELS[n]}`}
                className={n <= shown ? "on" : ""}
                onMouseEnter={() => setHover(n)}
                onClick={() => setRating(n)}
              >
                ★
              </button>
            ))}
          </div>
          <span className="muted" style={{ fontSize: 13 }}>{LABELS[shown]}</span>
        </div>
        {errors.rating && <span className="err">{errors.rating}</span>}
      </div>
      <div className="field">
        <label htmlFor="comentario">Comentário <span className="muted" style={{ fontWeight: 400 }}>(opcional)</span></label>
        <textarea
          id="comentario"
          maxLength={1200}
          placeholder="O que você pediu? Tem bastante opção vegana? Como foi o atendimento?"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
        {errors.comment && <span className="err">{errors.comment}</span>}
      </div>
      {needsName && (
        <div className="field">
          <label htmlFor="nome">Seu nome nas avaliações</label>
          <input id="nome" type="text" required minLength={2} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
          <span className="hint">Aparece junto da avaliação. Seu e-mail não aparece para ninguém.</span>
          {errors.displayName && <span className="err">{errors.displayName}</span>}
        </div>
      )}
      {errors.form && <div className="notice bad">{errors.form}</div>}
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn" disabled={sending}>{sending ? "Salvando…" : current ? "Salvar alterações" : "Publicar avaliação"}</button>
        {onCancel && <button type="button" className="btn ghost" onClick={onCancel}>Cancelar</button>}
      </div>
    </form>
  );
}
