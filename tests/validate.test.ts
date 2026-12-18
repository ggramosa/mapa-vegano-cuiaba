import { describe, expect, it } from "vitest";
import { safeNext } from "../src/lib/supabase/config";
import { cleanInstagram, parseDisplayName, parsePlace, parseReview, parseSuggestion } from "../src/lib/validate";

describe("parseReview", () => {
  it("aceita nota de 1 a 5 e limpa o comentário", () => {
    const r = parseReview({ rating: 5, comment: "  Ótimo!\n\n\n\nVoltarei.  " });
    expect(r).toEqual({ ok: true, data: { rating: 5, comment: "Ótimo!\n\nVoltarei." } });
  });
  it("comentário é opcional", () => expect(parseReview({ rating: "3" }).ok).toBe(true));
  it.each([0, 6, 3.5, "abc", null])("recusa nota %s", (rating) => {
    expect(parseReview({ rating }).ok).toBe(false);
  });
  it("recusa comentário longo demais", () => {
    expect(parseReview({ rating: 4, comment: "a".repeat(1201) }).ok).toBe(false);
  });
});

describe("parseDisplayName", () => {
  it("aceita nome comum", () => expect(parseDisplayName("  Maria   R. ")).toEqual({ ok: true, data: "Maria R." }));
  it("recusa links e HTML", () => {
    expect(parseDisplayName("www.spam.com").ok).toBe(false);
    expect(parseDisplayName("<b>x</b>").ok).toBe(false);
  });
  it("recusa nome curto demais", () => expect(parseDisplayName("M").ok).toBe(false));
});

describe("cleanInstagram", () => {
  it.each(["@raposavegana", "raposavegana", "https://www.instagram.com/raposavegana/", "instagram.com/RaposaVegana?hl=pt"])(
    "%s vira raposavegana",
    (v) => expect(cleanInstagram(v)).toBe("raposavegana"),
  );
  it("recusa texto com espaço", () => expect(cleanInstagram("raposa vegana")).toBeNull());
});

describe("parseSuggestion", () => {
  const ok = { name: "Lugar Novo", category: "restaurante", level: "vegano", address: "Rua 1, 100, Centro" };
  it("aceita o básico", () => expect(parseSuggestion(ok).ok).toBe(true));
  it("transforma @perfil em link do Instagram", () => {
    const r = parseSuggestion({ ...ok, link: "@lugarnovo" });
    expect(r.ok && r.data.link).toBe("https://instagram.com/lugarnovo");
  });
  it("delivery não precisa de endereço", () => {
    expect(parseSuggestion({ ...ok, category: "delivery", address: "" }).ok).toBe(true);
    expect(parseSuggestion({ ...ok, address: "" }).ok).toBe(false);
  });
  it("recusa tipo ou nível desconhecido", () => {
    const r = parseSuggestion({ ...ok, category: "bar", level: "x" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["category", "level"]);
  });
});

describe("parsePlace", () => {
  const ok = {
    name: "Raposa Vegana", category: "restaurante", level: "vegano", description: "Restaurante 100% vegano.",
    location: "https://www.google.com/maps/place/X/data=!3d-15.584107!4d-56.0804876", source: "olhardireto.com.br/x",
  };
  it("gera o slug e lê as coordenadas do link", () => {
    const r = parsePlace(ok);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.slug).toBe("raposa-vegana");
      expect([r.data.lat, r.data.lng]).toEqual([-15.584107, -56.0804876]);
      expect(r.data.source).toBe("https://olhardireto.com.br/x");
    }
  });
  it("exige localização, menos para delivery", () => {
    expect(parsePlace({ ...ok, location: "" }).ok).toBe(false);
    expect(parsePlace({ ...ok, category: "delivery", location: "" }).ok).toBe(true);
  });
  it("exige fonte", () => expect(parsePlace({ ...ok, source: "" }).ok).toBe(false));
});

describe("safeNext", () => {
  it("só aceita caminho interno", () => {
    expect(safeNext("/?lugar=ki-nutre")).toBe("/?lugar=ki-nutre");
    expect(safeNext("//site-malicioso.com")).toBe("/");
    expect(safeNext("/\\site-malicioso.com")).toBe("/");
    expect(safeNext("https://site-malicioso.com")).toBe("/");
    expect(safeNext(undefined)).toBe("/");
  });
});
