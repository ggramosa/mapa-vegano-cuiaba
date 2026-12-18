import { describe, expect, it } from "vitest";
import {
  coordsFromMapsUrl, directionsUrl, filterPlaces, normalize, slugify, sortPlaces, whatsappUrl, type Place,
} from "../src/lib/places";

const base: Omit<Place, "id" | "slug" | "name" | "category" | "level"> = {
  description: "", highlight: "", address: null, neighborhood: null, lat: null, lng: null, phone: null,
  instagram: null, website: null, source: "https://exemplo.com", checkedAt: "2026-12-18", rating: null, reviewCount: 0,
};
const p = (id: number, name: string, extra: Partial<Place>): Place =>
  ({ ...base, id, slug: slugify(name), name, category: "restaurante", level: "opcoes", ...extra });

const list = [
  p(1, "Raposa Vegana", { level: "vegano", neighborhood: "Alvorada", rating: 4.8, reviewCount: 10 }),
  p(2, "Ki-Nutre", { level: "vegetariano", highlight: "Almoço vegetariano", rating: 4.9, reviewCount: 3 }),
  p(3, "Burguer na Praça", { category: "lanchonete", highlight: "Hambúrguer vegano" }),
  p(4, "Açaí do Bairro", { category: "lanchonete", level: "vegano", rating: 3.5, reviewCount: 2 }),
];

describe("normalize", () => {
  it("tira acentos e deixa minúsculo", () => expect(normalize("  Açaí ÉPICO ")).toBe("acai epico"));
});

describe("filterPlaces", () => {
  it("busca sem acento e em várias palavras", () => {
    expect(filterPlaces(list, { q: "acai" }).map((x) => x.id)).toEqual([4]);
    expect(filterPlaces(list, { q: "hamburguer vegano" }).map((x) => x.id)).toEqual([3]);
  });
  it("busca também pelo bairro", () => expect(filterPlaces(list, { q: "alvorada" }).map((x) => x.id)).toEqual([1]));
  it("filtra por tipo e por nível ao mesmo tempo", () => {
    expect(filterPlaces(list, { categories: ["lanchonete"], levels: ["vegano"] }).map((x) => x.id)).toEqual([4]);
  });
  it("nota mínima deixa de fora quem não tem avaliação", () => {
    expect(filterPlaces(list, { minRating: 4 }).map((x) => x.id)).toEqual([1, 2]);
  });
  it("sem filtro devolve tudo", () => expect(filterPlaces(list, {})).toHaveLength(4));
});

describe("sortPlaces", () => {
  it("por padrão, 100% veganos primeiro e depois a nota", () => {
    expect(sortPlaces(list).map((x) => x.id)).toEqual([1, 4, 2, 3]);
  });
  it("por nota, sem avaliação vai para o fim", () => {
    expect(sortPlaces(list, "nota").map((x) => x.id)).toEqual([2, 1, 4, 3]);
  });
  it("por nome, em ordem alfabética do português", () => {
    expect(sortPlaces(list, "nome").map((x) => x.name)).toEqual(["Açaí do Bairro", "Burguer na Praça", "Ki-Nutre", "Raposa Vegana"]);
  });
  it("não muda a lista original", () => {
    const copy = [...list];
    sortPlaces(list, "nome");
    expect(list).toEqual(copy);
  });
});

describe("coordsFromMapsUrl", () => {
  it("lê o formato !3d!4d do link de um lugar", () => {
    const url = "https://www.google.com/maps/place/X/@-15.6,-56.1,17z/data=!3m1!4b1!4m6!3m5!8m2!3d-15.584107!4d-56.0804876";
    expect(coordsFromMapsUrl(url)).toEqual({ lat: -15.584107, lng: -56.0804876 });
  });
  it("lê o @lat,lng", () => {
    expect(coordsFromMapsUrl("https://www.google.com/maps/@-15.5989,-56.0949,15z")).toEqual({ lat: -15.5989, lng: -56.0949 });
  });
  it("aceita coordenadas digitadas", () => expect(coordsFromMapsUrl(" -15.59 , -56.09 ")).toEqual({ lat: -15.59, lng: -56.09 }));
  it("recusa o que não é coordenada", () => {
    expect(coordsFromMapsUrl("Rua Barão de Melgaço, 2600")).toBeNull();
    expect(coordsFromMapsUrl("123.4, 10.0")).toBeNull();
  });
});

describe("links", () => {
  it("WhatsApp só para celular", () => {
    expect(whatsappUrl("(65) 99240-7953")).toBe("https://wa.me/5565992407953");
    expect(whatsappUrl("(65) 3321-3540")).toBeNull();
    expect(whatsappUrl(null)).toBeNull();
  });
  it("rota usa as coordenadas quando existem", () => {
    expect(directionsUrl({ lat: -15.5, lng: -56.1, name: "X" })).toContain("destination=-15.5,-56.1");
    expect(directionsUrl({ lat: null, lng: null, name: "Veganeira" })).toContain("Veganeira%20Cuiab%C3%A1");
  });
  it("slugify", () => expect(slugify("Burguer na Praça!")).toBe("burguer-na-praca"));
});
