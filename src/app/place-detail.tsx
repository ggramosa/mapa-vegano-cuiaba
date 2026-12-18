"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CATEGORIES, directionsUrl, formatRating, LEVELS, whatsappUrl, type Place,
} from "@/lib/places";
import { LevelMark } from "./level-mark";
import { ReviewForm } from "./review-form";
import { Stars } from "./stars";
import { here, loginHref, useUser } from "./user";

export type Review = {
  id: number;
  rating: number;
  comment: string;
  author: string;
  createdAt: string;
  updatedAt: string;
  mine: boolean;
  hidden: boolean;
};

const dateFmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });
const fmtDate = (s: string) => dateFmt.format(new Date(s));

type Props = {
  place: Place;
  onBack: () => void;
  onRatingChange: (r: Pick<Place, "rating" | "reviewCount">) => void;
};

export function PlaceDetail({ place, onBack, onRatingChange }: Props) {
  const { user, loading: userLoading } = useUser();
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [error, setError] = useState(false);
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/lugares/${place.slug}`, { cache: "no-store" });
      if (!r.ok) throw new Error();
      const data = await r.json();
      setReviews(data.avaliacoes);
      onRatingChange({ rating: data.lugar.rating, reviewCount: data.lugar.reviewCount });
    } catch {
      setError(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place.slug]);

  // Recarrega quando a pessoa entra ou sai, para marcar a avaliação dela.
  useEffect(() => { load(); }, [load, user?.email]);

  const mine = reviews?.find((r) => r.mine) ?? null;
  const wa = whatsappUrl(place.phone);

  return (
    <div className="detail">
      <div className="detail-top">
        <button className="back" onClick={onBack}>← Todos os lugares</button>
        <h2>{place.name}</h2>
        <div className="sub">
          <LevelMark level={place.level} /> {LEVELS[place.level].label} · {CATEGORIES[place.category]}
        </div>
        <p className="desc">{place.description}</p>

        <dl className="facts">
          <dt>Endereço</dt>
          <dd>{place.address ? `${place.address}${place.neighborhood ? `, ${place.neighborhood}` : ""}` : "Só entrega e retirada"}</dd>
          {place.phone && (<><dt>Telefone</dt><dd>{place.phone}</dd></>)}
          {place.instagram && (
            <><dt>Instagram</dt><dd><a href={`https://instagram.com/${place.instagram}`} target="_blank" rel="noopener noreferrer">@{place.instagram}</a></dd></>
          )}
          {place.website && (
            <><dt>Site</dt><dd><a href={place.website} target="_blank" rel="noopener noreferrer">{new URL(place.website).hostname.replace(/^www\./, "")}</a></dd></>
          )}
          <dt>Conferido</dt>
          <dd>
            {new Date(place.checkedAt + "T12:00:00").toLocaleDateString("pt-BR")} ·{" "}
            <a href={place.source} target="_blank" rel="noopener noreferrer">fonte</a>
          </dd>
        </dl>

        <div className="actions">
          {place.lat !== null && (
            <a className="btn" href={directionsUrl(place)} target="_blank" rel="noopener noreferrer">Como chegar ↗</a>
          )}
          {wa && <a className="btn ghost" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>}
        </div>
      </div>

      <div className="section">
        <h3>Avaliações</h3>
        {place.reviewCount > 0 && (
          <div className="summary">
            <span className="big">{formatRating(place.rating)}</span>
            <span>
              <Stars value={place.rating ?? 0} size={16} />
              <br />
              <span className="muted" style={{ fontSize: 13 }}>
                {place.reviewCount} {place.reviewCount === 1 ? "avaliação" : "avaliações"}
              </span>
            </span>
          </div>
        )}

        {!userLoading && !user && (
          <p className="muted" style={{ fontSize: 14 }}>
            <Link href={loginHref(here())}>Entre com seu e-mail</Link> para avaliar este lugar.
          </p>
        )}
        {user && (!mine || editing) && (
          <ReviewForm
            slug={place.slug}
            current={editing ? mine : null}
            onSaved={async () => { setEditing(false); await load(); }}
            onCancel={editing ? () => setEditing(false) : undefined}
          />
        )}
      </div>

      <div className="section" style={{ borderBottom: 0 }}>
        {error && <div className="notice bad">Não foi possível carregar as avaliações.</div>}
        {!error && reviews === null && <p className="muted">Carregando avaliações…</p>}
        {reviews?.length === 0 && <p className="muted">Ninguém avaliou ainda. Já foi lá? Conte como foi.</p>}
        {reviews?.map((r) => (
          <article key={r.id} className="review">
            <header>
              <strong>
                {r.author}
                {r.mine && <span className="mine">{r.hidden ? "você · em revisão" : "você"}</span>}
              </strong>
              <span>{fmtDate(r.createdAt)}</span>
            </header>
            <Stars value={r.rating} />
            {r.comment && <p>{r.comment}</p>}
            {r.mine && !editing && (
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button className="btn small ghost" onClick={() => setEditing(true)}>Editar</button>
                <DeleteButton slug={place.slug} onDone={load} />
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

function DeleteButton({ slug, onDone }: { slug: string; onDone: () => void }) {
  const [confirm, setConfirm] = useState(false);
  if (!confirm) return <button className="btn small danger" onClick={() => setConfirm(true)}>Apagar</button>;
  return (
    <>
      <button
        className="btn small danger"
        onClick={async () => { await fetch(`/api/lugares/${slug}/avaliacao`, { method: "DELETE" }); onDone(); }}
      >
        Confirmar exclusão
      </button>
      <button className="btn small ghost" onClick={() => setConfirm(false)}>Cancelar</button>
    </>
  );
}
