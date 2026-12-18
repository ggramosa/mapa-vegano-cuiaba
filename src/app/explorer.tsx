"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CATEGORIES, filterPlaces, formatRating, LEVELS, sortPlaces, type Category, type Level, type Place,
} from "@/lib/places";
import { LevelMark } from "./level-mark";
import { PlaceDetail } from "./place-detail";

// O Leaflet usa window: o mapa só carrega no navegador.
const MapView = dynamic(() => import("./map-view"), { ssr: false, loading: () => <div className="map-loading" /> });

type Sort = "relevancia" | "nota" | "nome";

const SHORT_CATEGORY: Record<Category, string> = {
  restaurante: "Restaurante", lanchonete: "Lanche", doceria: "Doceria", loja: "Loja", delivery: "Delivery",
};

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function Explorer({ places }: { places: Place[] }) {
  const [q, setQ] = useState("");
  const [cats, setCats] = useState<Category[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [goodOnly, setGoodOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("relevancia");
  const [slug, setSlug] = useState<string | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [view, setView] = useState<"lista" | "mapa">("lista");
  // Notas atualizadas depois que alguém avalia, sem recarregar a página.
  const [ratings, setRatings] = useState<Record<number, Pick<Place, "rating" | "reviewCount">>>({});

  const all = useMemo(() => places.map((p) => ({ ...p, ...ratings[p.id] })), [places, ratings]);
  const shown = useMemo(
    () => sortPlaces(filterPlaces(all, { q, categories: cats, levels, minRating: goodOnly ? 4 : undefined }), sort),
    [all, q, cats, levels, goodOnly, sort],
  );
  const selected = all.find((p) => p.slug === slug) ?? null;
  const filtered = q || cats.length || levels.length || goodOnly;

  // O lugar aberto fica na URL (?lugar=slug), para dar para compartilhar o link.
  useEffect(() => {
    const read = () => setSlug(new URLSearchParams(window.location.search).get("lugar"));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const open = useCallback((p: Place | null, fromMap = false) => {
    setSlug(p?.slug ?? null);
    const url = p ? `/?lugar=${p.slug}` : "/";
    window.history.pushState(null, "", url);
    if (p && fromMap) setView("lista");
  }, []);

  const clear = () => { setQ(""); setCats([]); setLevels([]); setGoodOnly(false); };

  return (
    <div className="explorer" data-view={view}>
      <aside className="panel" aria-label="Lugares">
        {selected ? (
          <PlaceDetail
            key={selected.slug}
            place={selected}
            onBack={() => open(null)}
            onRatingChange={(r) => setRatings((m) => ({ ...m, [selected.id]: r }))}
          />
        ) : (
          <>
            <div className="panel-head">
              <div className="count">
                <strong>{String(shown.length).padStart(2, "0")}</strong>
                <span>
                  {shown.length === 1 ? "lugar" : "lugares"} com comida vegana
                  {filtered ? <> · <button className="linkbtn" onClick={clear}>limpar filtros</button></> : null}
                </span>
              </div>
              <div className="search">
                <label htmlFor="busca" className="sr-only">Buscar</label>
                <input
                  id="busca"
                  type="search"
                  placeholder="Buscar por nome, bairro ou prato"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  autoComplete="off"
                />
              </div>
              <div className="filters">
                <div className="fgroup" role="group" aria-label="Quanto é vegano">
                  {(Object.keys(LEVELS) as Level[]).map((k) => (
                    <button key={k} className="toggle" aria-pressed={levels.includes(k)} onClick={() => setLevels((l) => toggle(l, k))}>
                      <LevelMark level={k} />{LEVELS[k].chip}
                    </button>
                  ))}
                </div>
                <div className="fgroup" role="group" aria-label="Tipo de lugar">
                  {(Object.keys(CATEGORIES) as Category[]).map((k) => (
                    <button key={k} className="toggle" aria-pressed={cats.includes(k)} onClick={() => setCats((c) => toggle(c, k))}>
                      {SHORT_CATEGORY[k]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="toolbar">
                <span>Ordem</span>
                <label>
                  <span className="sr-only">Ordenar por</span>
                  <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                    <option value="relevancia">mais veganos primeiro</option>
                    <option value="nota">melhor avaliados</option>
                    <option value="nome">nome, de A a Z</option>
                  </select>
                </label>
                <button className="toggle solo" aria-pressed={goodOnly} onClick={() => setGoodOnly((g) => !g)}>
                  Só nota 4+
                </button>
              </div>
            </div>
            {shown.length === 0 ? (
              <div className="empty">
                Nenhum lugar com esses filtros.{" "}
                <button className="linkbtn" onClick={clear}>Limpar filtros</button> ou <a href="/sugerir">sugerir um lugar</a>.
              </div>
            ) : (
              <ol className="list">
                {shown.map((p, i) => (
                  <li
                    key={p.id}
                    className={`item${hovered === p.id ? " hover" : ""}`}
                    onMouseEnter={() => setHovered(p.id)}
                    onMouseLeave={() => setHovered(null)}
                  >
                    <button onClick={() => open(p)}>
                      <span className="num">{String(i + 1).padStart(2, "0")}</span>
                      <span className="body">
                        <span className="name">{p.name}</span>
                        <span className="meta">
                          <LevelMark level={p.level} /> {LEVELS[p.level].short} · {CATEGORIES[p.category]}
                          {p.neighborhood ? ` · ${p.neighborhood}` : ""}
                        </span>
                        {p.highlight && <span className="hl">{p.highlight}</span>}
                      </span>
                      <span className="score">
                        {p.reviewCount > 0 ? (
                          <>{formatRating(p.rating)} ★<small>{p.reviewCount} aval.</small></>
                        ) : (
                          <small>sem nota</small>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
            <div className="panel-foot">
              Cada lugar foi conferido antes de entrar no guia. Horário e cardápio mudam: confirme antes de ir.
            </div>
          </>
        )}
      </aside>
      <section className="map-wrap" aria-label="Mapa">
        <MapView
          places={shown.some((p) => p.id === selected?.id) || !selected ? shown : [...shown, selected]}
          numbers={new Map(shown.map((p, i) => [p.id, i + 1]))}
          selected={selected}
          hovered={hovered}
          visible={view === "mapa"}
          onSelect={(p) => open(p, true)}
        />
      </section>
      <div className="mobile-switch" role="group" aria-label="Ver como">
        <button aria-pressed={view === "lista"} onClick={() => setView("lista")}>Lista</button>
        <button aria-pressed={view === "mapa"} onClick={() => setView("mapa")}>Mapa</button>
      </div>
    </div>
  );
}
