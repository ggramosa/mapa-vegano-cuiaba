import { sql } from "drizzle-orm";
import {
  boolean, check, date, doublePrecision, index, integer, pgEnum, pgTable, serial, smallint, text, timestamp, unique, uuid,
} from "drizzle-orm/pg-core";

/** Tipo de lugar. As chaves e os nomes em português ficam em src/lib/places.ts. */
export const category = pgEnum("category", ["restaurante", "lanchonete", "doceria", "loja", "delivery"]);

/** O quanto o lugar é vegano: tudo, cardápio vegetariano com pratos veganos, ou só algumas opções. */
export const veganLevel = pgEnum("vegan_level", ["vegano", "vegetariano", "opcoes"]);

export const places = pgTable(
  "places",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    category: category("category").notNull(),
    level: veganLevel("level").notNull(),
    description: text("description").notNull(),
    /** O que tem de vegano no lugar (ex.: "hambúrguer de grão-de-bico"). */
    highlight: text("highlight").notNull().default(""),
    address: text("address"),
    neighborhood: text("neighborhood"),
    /** Lugares só de delivery ficam sem coordenadas e aparecem só na lista. */
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    phone: text("phone"),
    instagram: text("instagram"),
    website: text("website"),
    /** Onde conferimos que o lugar existe e o que ele oferece de vegano. */
    source: text("source").notNull(),
    checkedAt: date("checked_at").notNull(),
    published: boolean("published").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("places_coords", sql`(${t.lat} is null) = (${t.lng} is null)`),
    check("places_lat", sql`${t.lat} is null or ${t.lat} between -90 and 90`),
    check("places_lng", sql`${t.lng} is null or ${t.lng} between -180 and 180`),
  ],
);

/** Nome público de quem avalia. O e-mail fica só no Supabase Auth. */
export const profiles = pgTable("profiles", {
  userId: uuid("user_id").primaryKey(),
  displayName: text("display_name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    placeId: integer("place_id").notNull().references(() => places.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => profiles.userId, { onDelete: "cascade" }),
    rating: smallint("rating").notNull(),
    comment: text("comment").notNull().default(""),
    /** Escondida pela moderação: some do site e da média. */
    hidden: boolean("hidden").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("reviews_one_per_user").on(t.placeId, t.userId),
    check("reviews_rating", sql`${t.rating} between 1 and 5`),
    index("reviews_place_idx").on(t.placeId),
  ],
);

export const suggestionStatus = pgEnum("suggestion_status", ["pendente", "aprovada", "recusada"]);

export const suggestions = pgTable(
  "suggestions",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id").notNull().references(() => profiles.userId, { onDelete: "cascade" }),
    name: text("name").notNull(),
    category: category("category").notNull(),
    level: veganLevel("level").notNull(),
    address: text("address").notNull().default(""),
    /** Instagram, site ou link do Google Maps. */
    link: text("link"),
    note: text("note").notNull().default(""),
    status: suggestionStatus("status").notNull().default("pendente"),
    placeId: integer("place_id").references(() => places.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  },
  (t) => [index("suggestions_status_idx").on(t.status), index("suggestions_user_idx").on(t.userId, t.createdAt)],
);

export type PlaceRow = typeof places.$inferSelect;
export type ReviewRow = typeof reviews.$inferSelect;
export type SuggestionRow = typeof suggestions.$inferSelect;
