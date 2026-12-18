import { db } from "@/db";
import { listPlaces } from "@/lib/data";
import { CATEGORIES, filterPlaces, isCategory, isLevel, LEVELS, sortPlaces } from "@/lib/places";
import { json } from "@/lib/server";

/**
 * GET /api/lugares
 * Filtros opcionais: ?q=açaí  ?tipo=restaurante,loja  ?nivel=vegano  ?nota=4  ?ordem=nota|nome
 */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const list = (k: string) => (p.get(k) ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const nota = Number(p.get("nota"));
  const ordem = p.get("ordem");
  const lugares = sortPlaces(
    filterPlaces(await listPlaces(db), {
      q: p.get("q") ?? "",
      categories: list("tipo").filter(isCategory),
      levels: list("nivel").filter(isLevel),
      minRating: nota >= 1 && nota <= 5 ? nota : undefined,
    }),
    ordem === "nota" || ordem === "nome" ? ordem : "relevancia",
  );
  return json({
    total: lugares.length,
    tipos: CATEGORIES,
    niveis: Object.fromEntries(Object.entries(LEVELS).map(([k, v]) => [k, v.label])),
    lugares,
  });
}
