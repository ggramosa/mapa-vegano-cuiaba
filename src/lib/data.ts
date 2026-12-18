import { and, count, desc, eq, gte, or, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "../db/schema";
import type { Place } from "./places";
import type { PlaceInput, ReviewInput, SuggestionInput } from "./validate";

const { places, profiles, reviews, suggestions } = schema;

/** As funções recebem o banco como parâmetro, para os testes rodarem num Postgres separado. */
export type Db = PostgresJsDatabase<typeof schema>;

// Média e total só das avaliações visíveis (as escondidas pela moderação não contam).
const visible = sql`${reviews.hidden} = false`;
const ratingCols = {
  rating: sql<number | null>`round(avg(${reviews.rating}) filter (where ${visible}), 1)::float8`,
  reviewCount: sql<number>`(count(${reviews.id}) filter (where ${visible}))::int`,
};

const placeCols = {
  id: places.id, slug: places.slug, name: places.name, category: places.category, level: places.level,
  description: places.description, highlight: places.highlight, address: places.address,
  neighborhood: places.neighborhood, lat: places.lat, lng: places.lng, phone: places.phone,
  instagram: places.instagram, website: places.website, source: places.source, checkedAt: places.checkedAt,
};

export async function listPlaces(db: Db): Promise<Place[]> {
  return db
    .select({ ...placeCols, ...ratingCols })
    .from(places)
    .leftJoin(reviews, eq(reviews.placeId, places.id))
    .where(eq(places.published, true))
    .groupBy(places.id)
    .orderBy(places.name);
}

export async function getPlace(db: Db, slug: string): Promise<Place | null> {
  const [row] = await db
    .select({ ...placeCols, ...ratingCols })
    .from(places)
    .leftJoin(reviews, eq(reviews.placeId, places.id))
    .where(and(eq(places.slug, slug), eq(places.published, true)))
    .groupBy(places.id);
  return row ?? null;
}

export type PublicReview = {
  id: number;
  rating: number;
  comment: string;
  author: string;
  createdAt: Date;
  updatedAt: Date;
  mine: boolean;
  /** Só aparece true na avaliação da própria pessoa, quando a moderação a escondeu. */
  hidden: boolean;
};

/**
 * Avaliações visíveis de um lugar, as mais novas primeiro.
 * A da pessoa logada vem marcada (mine) e aparece para ela mesmo se estiver escondida.
 */
export async function listReviews(db: Db, placeId: number, userId?: string): Promise<PublicReview[]> {
  const rows = await db
    .select({
      id: reviews.id, rating: reviews.rating, comment: reviews.comment, author: profiles.displayName,
      createdAt: reviews.createdAt, updatedAt: reviews.updatedAt, userId: reviews.userId, hidden: reviews.hidden,
    })
    .from(reviews)
    .innerJoin(profiles, eq(profiles.userId, reviews.userId))
    .where(and(
      eq(reviews.placeId, placeId),
      userId ? or(eq(reviews.hidden, false), eq(reviews.userId, userId)) : eq(reviews.hidden, false),
    ))
    .orderBy(desc(reviews.createdAt));
  return rows.map(({ userId: uid, ...r }) => ({ ...r, mine: uid === userId }));
}

export async function getProfile(db: Db, userId: string) {
  const [row] = await db.select().from(profiles).where(eq(profiles.userId, userId));
  return row ?? null;
}

export async function saveProfile(db: Db, userId: string, displayName: string) {
  await db
    .insert(profiles)
    .values({ userId, displayName })
    .onConflictDoUpdate({ target: profiles.userId, set: { displayName } });
}

/**
 * Cria ou atualiza a avaliação da pessoa para o lugar (uma por pessoa, garantido pelo banco).
 * Editar não tira uma avaliação da moderação: se ela foi escondida, continua escondida.
 */
export async function saveReview(db: Db, placeId: number, userId: string, input: ReviewInput) {
  const [row] = await db
    .insert(reviews)
    .values({ placeId, userId, ...input })
    .onConflictDoUpdate({
      target: [reviews.placeId, reviews.userId],
      set: { rating: input.rating, comment: input.comment, updatedAt: sql`now()` },
    })
    .returning({ id: reviews.id, hidden: reviews.hidden });
  return row;
}

export async function deleteReview(db: Db, placeId: number, userId: string) {
  const rows = await db
    .delete(reviews)
    .where(and(eq(reviews.placeId, placeId), eq(reviews.userId, userId)))
    .returning({ id: reviews.id });
  return rows.length > 0;
}

/** Limite de sugestões por pessoa em 24 horas. */
export const SUGGESTIONS_PER_DAY = 5;

export async function createSuggestion(db: Db, userId: string, input: SuggestionInput) {
  const [{ n }] = await db
    .select({ n: count() })
    .from(suggestions)
    .where(and(eq(suggestions.userId, userId), gte(suggestions.createdAt, sql`now() - interval '1 day'`)));
  if (n >= SUGGESTIONS_PER_DAY) return null;
  const [row] = await db.insert(suggestions).values({ userId, ...input }).returning({ id: suggestions.id });
  return row;
}

// ---------- Painel de admin ----------

export async function adminListPlaces(db: Db) {
  return db
    .select({ ...placeCols, published: places.published, ...ratingCols })
    .from(places)
    .leftJoin(reviews, eq(reviews.placeId, places.id))
    .groupBy(places.id)
    .orderBy(places.name);
}

export async function adminListSuggestions(db: Db) {
  return db
    .select({
      id: suggestions.id, name: suggestions.name, category: suggestions.category, level: suggestions.level,
      address: suggestions.address, link: suggestions.link, note: suggestions.note, status: suggestions.status,
      createdAt: suggestions.createdAt, author: profiles.displayName,
    })
    .from(suggestions)
    .innerJoin(profiles, eq(profiles.userId, suggestions.userId))
    .orderBy(sql`${suggestions.status} = 'pendente' desc`, desc(suggestions.createdAt))
    .limit(200);
}

export async function adminListReviews(db: Db) {
  return db
    .select({
      id: reviews.id, rating: reviews.rating, comment: reviews.comment, hidden: reviews.hidden,
      createdAt: reviews.createdAt, author: profiles.displayName, place: places.name, slug: places.slug,
    })
    .from(reviews)
    .innerJoin(profiles, eq(profiles.userId, reviews.userId))
    .innerJoin(places, eq(places.id, reviews.placeId))
    .orderBy(desc(reviews.createdAt))
    .limit(200);
}

export async function setReviewHidden(db: Db, id: number, hidden: boolean) {
  const rows = await db.update(reviews).set({ hidden }).where(eq(reviews.id, id)).returning({ id: reviews.id });
  return rows.length > 0;
}

export async function createPlace(db: Db, input: PlaceInput, suggestionId?: number) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(places)
      .values({ ...input, checkedAt: sql`current_date` })
      .returning({ id: places.id, slug: places.slug });
    if (suggestionId) {
      await tx
        .update(suggestions)
        .set({ status: "aprovada", placeId: row.id, reviewedAt: sql`now()` })
        .where(eq(suggestions.id, suggestionId));
    }
    return row;
  });
}

export async function updatePlace(db: Db, id: number, input: PlaceInput) {
  const rows = await db
    .update(places)
    .set({ ...input, checkedAt: sql`current_date`, updatedAt: sql`now()` })
    .where(eq(places.id, id))
    .returning({ id: places.id, slug: places.slug });
  return rows[0] ?? null;
}

export async function setPlacePublished(db: Db, id: number, published: boolean) {
  const rows = await db
    .update(places)
    .set({ published, updatedAt: sql`now()` })
    .where(eq(places.id, id))
    .returning({ slug: places.slug });
  return rows[0] ?? null;
}

export async function rejectSuggestion(db: Db, id: number) {
  const rows = await db
    .update(suggestions)
    .set({ status: "recusada", reviewedAt: sql`now()` })
    .where(eq(suggestions.id, id))
    .returning({ id: suggestions.id });
  return rows.length > 0;
}
