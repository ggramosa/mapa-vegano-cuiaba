/** Tipos, rótulos e filtros dos lugares. Sem dependências de servidor: roda na página e na API. */

export const CATEGORIES = {
  restaurante: "Restaurante",
  lanchonete: "Lanchonete e hamburgueria",
  doceria: "Doceria e padaria",
  loja: "Loja e empório",
  delivery: "Só delivery",
} as const;

export const LEVELS = {
  vegano: { label: "100% vegano", short: "Vegano", chip: "100% vegano" },
  vegetariano: { label: "Vegetariano com pratos veganos", short: "Vegetariano", chip: "Vegetariano" },
  opcoes: { label: "Tem opção vegana", short: "Opção vegana", chip: "Com opção" },
} as const;

export type Category = keyof typeof CATEGORIES;
export type Level = keyof typeof LEVELS;

export const isCategory = (v: unknown): v is Category => typeof v === "string" && v in CATEGORIES;
export const isLevel = (v: unknown): v is Level => typeof v === "string" && v in LEVELS;

/** O que a página e a API recebem de cada lugar. */
export type Place = {
  id: number;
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
  checkedAt: string;
  rating: number | null;
  reviewCount: number;
};

export type Filters = {
  q?: string;
  categories?: Category[];
  levels?: Level[];
  /** Nota mínima (1 a 5). Lugares sem avaliação ficam de fora quando há nota mínima. */
  minRating?: number;
};

/** Minúsculas e sem acento, para "acai" achar "Açaí". */
export const normalize = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export function filterPlaces<T extends Place>(list: T[], f: Filters): T[] {
  const terms = normalize(f.q ?? "").split(/\s+/).filter(Boolean);
  return list.filter((p) => {
    if (f.categories?.length && !f.categories.includes(p.category)) return false;
    if (f.levels?.length && !f.levels.includes(p.level)) return false;
    if (f.minRating && (p.rating === null || p.rating < f.minRating)) return false;
    if (!terms.length) return true;
    const hay = normalize([p.name, p.description, p.highlight, p.neighborhood ?? "", CATEGORIES[p.category]].join(" "));
    return terms.every((t) => hay.includes(t));
  });
}

const LEVEL_ORDER: Record<Level, number> = { vegano: 0, vegetariano: 1, opcoes: 2 };

/** Ordem padrão: primeiro os 100% veganos, depois a nota, depois o nome. */
export function sortPlaces<T extends Place>(list: T[], by: "relevancia" | "nota" | "nome" = "relevancia"): T[] {
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, "pt-BR");
  const byRating = (a: T, b: T) => (b.rating ?? 0) - (a.rating ?? 0) || b.reviewCount - a.reviewCount;
  return [...list].sort((a, b) => {
    if (by === "nome") return byName(a, b);
    if (by === "nota") return byRating(a, b) || byName(a, b);
    return LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || byRating(a, b) || byName(a, b);
  });
}

/** Link de rota no Google Maps a partir das coordenadas (ou do nome, para quem não tem endereço). */
export function directionsUrl(p: Pick<Place, "lat" | "lng" | "name">) {
  if (p.lat !== null && p.lng !== null) return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + " Cuiabá")}`;
}

/** "(65) 99240-7953" vira link de WhatsApp quando é celular (9 dígitos depois do DDD). */
export function whatsappUrl(phone: string | null) {
  const d = (phone ?? "").replace(/\D/g, "");
  return d.length === 11 && d[2] === "9" ? `https://wa.me/55${d}` : null;
}

/** Pega as coordenadas de um link do Google Maps ("@-15.58,-56.08" ou "!3d-15.58!4d-56.08"). */
export function coordsFromMapsUrl(url: string): { lat: number; lng: number } | null {
  const m = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ?? url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ?? url.match(/^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/);
  if (!m) return null;
  const lat = Number(m[1]), lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

/** Transforma um nome em slug de URL: "Burguer na Praça" vira "burguer-na-praca". */
export const slugify = (s: string) => normalize(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

export const formatRating = (r: number | null) => (r === null ? "–" : r.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
