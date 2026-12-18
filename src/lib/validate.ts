import { coordsFromMapsUrl, isCategory, isLevel, slugify, type Category, type Level } from "./places";

type Errors = Record<string, string>;
export type Result<T> = { ok: true; data: T } | { ok: false; errors: Errors };

/** Texto de uma linha: sem espaços repetidos nas pontas ou no meio. */
const line = (v: unknown) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "");
/** Texto longo: mantém as quebras de linha, mas no máximo uma linha em branco seguida. */
const block = (v: unknown) => (typeof v === "string" ? v.trim().replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n") : "");

/** Aceita "site.com.br" e devolve "https://site.com.br". Recusa o que não for http(s). */
export function cleanUrl(v: unknown): string | null {
  let s = line(v);
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  try {
    const u = new URL(s);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) return null;
    return u.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

/** "@raposavegana", "instagram.com/raposavegana/" ou "raposavegana" viram "raposavegana". */
export function cleanInstagram(v: unknown): string | null {
  const s = line(v).replace(/^@/, "").replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "").split(/[/?#]/)[0];
  return /^[a-z0-9._]{1,30}$/i.test(s) ? s.toLowerCase() : null;
}

export type ReviewInput = { rating: number; comment: string };

export function parseReview(body: Record<string, unknown>): Result<ReviewInput> {
  const e: Errors = {};
  const rating = Number(body.rating);
  const comment = block(body.comment);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) e.rating = "Escolha de 1 a 5 estrelas.";
  if (comment.length > 1200) e.comment = "Use até 1200 caracteres.";
  if (Object.keys(e).length) return { ok: false, errors: e };
  return { ok: true, data: { rating, comment } };
}

export function parseDisplayName(v: unknown): Result<string> {
  const name = line(v);
  if (name.length < 2 || name.length > 40) return { ok: false, errors: { displayName: "Use um nome entre 2 e 40 caracteres." } };
  if (/[<>]|https?:|www\./i.test(name)) return { ok: false, errors: { displayName: "Use só o seu nome, sem links." } };
  return { ok: true, data: name };
}

export type SuggestionInput = {
  name: string;
  category: Category;
  level: Level;
  address: string;
  link: string | null;
  note: string;
};

export function parseSuggestion(body: Record<string, unknown>): Result<SuggestionInput> {
  const e: Errors = {};
  const name = line(body.name);
  const address = line(body.address);
  const link = body.link ? cleanUrl(body.link) ?? (cleanInstagram(body.link) ? `https://instagram.com/${cleanInstagram(body.link)}` : null) : null;
  const note = block(body.note);
  if (name.length < 2 || name.length > 80) e.name = "Escreva o nome do lugar.";
  if (!isCategory(body.category)) e.category = "Escolha o tipo de lugar.";
  if (!isLevel(body.level)) e.level = "Diga o quanto o lugar é vegano.";
  if (body.category !== "delivery" && address.length < 5) e.address = "Informe o endereço ou um ponto de referência.";
  if (address.length > 160) e.address = "Use até 160 caracteres.";
  if (body.link && !link) e.link = "Link inválido.";
  if (note.length > 1000) e.note = "Use até 1000 caracteres.";
  if (Object.keys(e).length) return { ok: false, errors: e };
  return {
    ok: true,
    data: { name, category: body.category as Category, level: body.level as Level, address, link, note },
  };
}

export type PlaceInput = {
  slug: string;
  name: string;
  category: Category;
  level: Level;
  description: string;
  highlight: string;
  address: string | null;
  neighborhood: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  instagram: string | null;
  website: string | null;
  source: string;
  published: boolean;
};

/** Cadastro e edição de lugar pelo painel. A localização pode vir como link do Google Maps ou "lat, lng". */
export function parsePlace(body: Record<string, unknown>): Result<PlaceInput> {
  const e: Errors = {};
  const name = line(body.name);
  const slug = slugify(line(body.slug) || name);
  const description = line(body.description);
  const highlight = line(body.highlight);
  const address = line(body.address) || null;
  const neighborhood = line(body.neighborhood) || null;
  const phone = line(body.phone) || null;
  const instagram = body.instagram ? cleanInstagram(body.instagram) : null;
  const website = body.website ? cleanUrl(body.website) : null;
  const source = cleanUrl(body.source);
  const location = line(body.location);
  const coords = location ? coordsFromMapsUrl(location) : null;

  if (name.length < 2 || name.length > 80) e.name = "Nome entre 2 e 80 caracteres.";
  if (!slug) e.slug = "Endereço da página inválido.";
  if (!isCategory(body.category)) e.category = "Escolha o tipo de lugar.";
  if (!isLevel(body.level)) e.level = "Escolha o nível.";
  if (description.length < 10 || description.length > 300) e.description = "Descrição entre 10 e 300 caracteres.";
  if (highlight.length > 80) e.highlight = "Destaque com até 80 caracteres.";
  if (location && !coords) e.location = "Cole um link do Google Maps ou escreva \"latitude, longitude\".";
  if (!location && body.category !== "delivery") e.location = "Lugares com endereço precisam da localização.";
  if (phone && !/^[\d\s()+-]{8,20}$/.test(phone)) e.phone = "Telefone inválido.";
  if (body.instagram && !instagram) e.instagram = "Instagram inválido.";
  if (body.website && !website) e.website = "Site inválido.";
  if (!source) e.source = "Informe o link onde o lugar foi conferido.";

  if (Object.keys(e).length) return { ok: false, errors: e };
  return {
    ok: true,
    data: {
      slug, name, category: body.category as Category, level: body.level as Level, description, highlight,
      address, neighborhood, lat: coords?.lat ?? null, lng: coords?.lng ?? null, phone, instagram, website,
      source: source!, published: body.published === undefined ? true : body.published === true,
    },
  };
}
