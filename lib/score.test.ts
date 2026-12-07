import { describe, expect, it } from "vitest";
import { MAX_SCORE, parseScore } from "./score";

describe("parseScore", () => {
  it("0 ve pozitif tam sayıları kabul eder (sayı ya da metin)", () => {
    expect(parseScore(0)).toBe(0);
    expect(parseScore(7)).toBe(7);
    expect(parseScore("12")).toBe(12);
    expect(parseScore(" 3 ")).toBe(3);
    expect(parseScore(MAX_SCORE)).toBe(MAX_SCORE);
  });

  it("geçersiz skorları reddeder", () => {
    expect(parseScore(-1)).toBeNull();
    expect(parseScore(MAX_SCORE + 1)).toBeNull();
    expect(parseScore(2.5)).toBeNull();
    expect(parseScore("2.5")).toBeNull();
    expect(parseScore("")).toBeNull();
    expect(parseScore("abc")).toBeNull();
    expect(parseScore(null)).toBeNull();
    expect(parseScore(undefined)).toBeNull();
  });
});
