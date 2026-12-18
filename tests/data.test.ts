/**
 * Testes das consultas num Postgres de verdade.
 * Rodam quando TEST_DATABASE_URL está definida (no GitHub Actions há um Postgres de serviço).
 * O banco é apagado e recriado pelas migrações a cada execução.
 */
import { randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "../src/db/schema";
import {
  createSuggestion, deleteReview, getPlace, listPlaces, listReviews, saveProfile, saveReview, setReviewHidden,
  SUGGESTIONS_PER_DAY, type Db,
} from "../src/lib/data";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("banco de dados", () => {
  let sql: ReturnType<typeof postgres>;
  let db: Db;
  const ana = randomUUID();
  const bia = randomUUID();

  beforeAll(async () => {
    sql = postgres(url!, { max: 1, onnotice: () => {} });
    await sql`drop schema if exists public cascade`;
    await sql`drop schema if exists drizzle cascade`;
    await sql`create schema public`;
    db = drizzle(sql, { schema });
    await migrate(db, { migrationsFolder: "drizzle" });
    await saveProfile(db, ana, "Ana");
    await saveProfile(db, bia, "Bia");
  });
  afterAll(async () => { await sql?.end(); });

  it("a migração cadastra os lugares iniciais, todos com fonte", async () => {
    const places = await listPlaces(db);
    expect(places.length).toBeGreaterThanOrEqual(12);
    expect(places.every((p) => p.source.startsWith("https://"))).toBe(true);
    expect(places.find((p) => p.slug === "veganeira")?.lat).toBeNull();
    expect(places.every((p) => p.rating === null && p.reviewCount === 0)).toBe(true);
  });

  it("calcula a média e o total de avaliações", async () => {
    const raposa = (await getPlace(db, "raposa-vegana"))!;
    await saveReview(db, raposa.id, ana, { rating: 5, comment: "Muito bom" });
    await saveReview(db, raposa.id, bia, { rating: 4, comment: "" });
    const p = (await getPlace(db, "raposa-vegana"))!;
    expect(p.rating).toBe(4.5);
    expect(p.reviewCount).toBe(2);
  });

  it("cada pessoa tem uma avaliação por lugar: avaliar de novo edita", async () => {
    const raposa = (await getPlace(db, "raposa-vegana"))!;
    await saveReview(db, raposa.id, ana, { rating: 3, comment: "Mudei de ideia" });
    const reviews = await listReviews(db, raposa.id, ana);
    expect(reviews).toHaveLength(2);
    expect(reviews.find((r) => r.mine)).toMatchObject({ rating: 3, comment: "Mudei de ideia", author: "Ana" });
    expect((await getPlace(db, "raposa-vegana"))!.rating).toBe(3.5);
  });

  it("avaliação escondida sai da média e da lista, mas a autora ainda a vê", async () => {
    const raposa = (await getPlace(db, "raposa-vegana"))!;
    const bias = (await listReviews(db, raposa.id, bia)).find((r) => r.mine)!;
    await setReviewHidden(db, bias.id, true);
    expect((await getPlace(db, "raposa-vegana"))!).toMatchObject({ rating: 3, reviewCount: 1 });
    expect(await listReviews(db, raposa.id)).toHaveLength(1);
    expect((await listReviews(db, raposa.id, bia)).find((r) => r.mine)).toMatchObject({ hidden: true });

    // Editar não tira da moderação.
    const saved = await saveReview(db, raposa.id, bia, { rating: 5, comment: "editei" });
    expect(saved.hidden).toBe(true);
  });

  it("o banco recusa nota fora de 1 a 5", async () => {
    const ki = (await getPlace(db, "ki-nutre"))!;
    await expect(saveReview(db, ki.id, ana, { rating: 9, comment: "" })).rejects.toThrow();
  });

  it("apagar só remove a avaliação da própria pessoa", async () => {
    const raposa = (await getPlace(db, "raposa-vegana"))!;
    expect(await deleteReview(db, raposa.id, ana)).toBe(true);
    expect(await deleteReview(db, raposa.id, ana)).toBe(false);
    expect((await listReviews(db, raposa.id, bia)).map((r) => r.author)).toEqual(["Bia"]);
  });

  it("limita as sugestões por pessoa por dia", async () => {
    const s = { name: "Lugar", category: "loja" as const, level: "vegano" as const, address: "Rua X", link: null, note: "" };
    for (let i = 0; i < SUGGESTIONS_PER_DAY; i++) expect(await createSuggestion(db, ana, s)).not.toBeNull();
    expect(await createSuggestion(db, ana, s)).toBeNull();
    expect(await createSuggestion(db, bia, s)).not.toBeNull();
  });
});
