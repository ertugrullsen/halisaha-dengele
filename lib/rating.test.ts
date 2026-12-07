import { describe, expect, it } from "vitest";
import { LEVELS, MAX_RATING, MIN_RATING, parseLevel, parseRating } from "./rating";

describe("LEVELS", () => {
  it("dört seviyeyi doğru puanlarla tanımlar", () => {
    expect(LEVELS.map((l) => [l.label, l.rating])).toEqual([
      ["Başlangıç", 800],
      ["Orta", 1000],
      ["İyi", 1200],
      ["Çok iyi", 1400],
    ]);
  });
});

describe("parseLevel", () => {
  it("boş değerde undefined döner (veritabanı varsayılanı kullanılır)", () => {
    expect(parseLevel("")).toBeUndefined();
    expect(parseLevel(null)).toBeUndefined();
  });

  it("geçerli seviye puanını sayıya çevirir", () => {
    expect(parseLevel("800")).toBe(800);
    expect(parseLevel("1000")).toBe(1000);
    expect(parseLevel("1200")).toBe(1200);
    expect(parseLevel("1400")).toBe(1400);
  });

  it("listede olmayan değerlerde null döner", () => {
    expect(parseLevel("900")).toBeNull();
    expect(parseLevel("5000")).toBeNull();
    expect(parseLevel("abc")).toBeNull();
    expect(parseLevel("1000.5")).toBeNull();
  });
});

describe("parseRating", () => {
  it("tam sayı puanları kabul eder (sayı ya da metin)", () => {
    expect(parseRating(1234)).toBe(1234);
    expect(parseRating("987")).toBe(987);
    expect(parseRating("  1100 ")).toBe(1100);
  });

  it("sınır değerleri kabul eder", () => {
    expect(parseRating(MIN_RATING)).toBe(MIN_RATING);
    expect(parseRating(MAX_RATING)).toBe(MAX_RATING);
  });

  it("aralık dışındaki puanları reddeder", () => {
    expect(parseRating(MIN_RATING - 1)).toBeNull();
    expect(parseRating(MAX_RATING + 1)).toBeNull();
  });

  it("tam sayı olmayan ya da sayı olmayan değerleri reddeder", () => {
    expect(parseRating(1000.5)).toBeNull();
    expect(parseRating("1000.5")).toBeNull();
    expect(parseRating("1e3")).toBeNull();
    expect(parseRating("")).toBeNull();
    expect(parseRating("abc")).toBeNull();
    expect(parseRating(NaN)).toBeNull();
    expect(parseRating(Infinity)).toBeNull();
    expect(parseRating(null)).toBeNull();
    expect(parseRating(undefined)).toBeNull();
  });
});
