import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext", () => {
  it("site içi yolları olduğu gibi bırakır", () => {
    expect(safeNext("/g/abc")).toBe("/g/abc");
    expect(safeNext("/katil/abc?x=1")).toBe("/katil/abc?x=1");
  });

  it("başka siteye gidecek değerleri ana sayfaya çevirir", () => {
    expect(safeNext("https://kotu.example")).toBe("/");
    expect(safeNext("//kotu.example")).toBe("/");
    expect(safeNext("/\\kotu.example")).toBe("/");
    expect(safeNext("/a\r\nSet-Cookie: x=1")).toBe("/");
  });

  it("boş ya da metin olmayan değerde ana sayfaya döner", () => {
    expect(safeNext("")).toBe("/");
    expect(safeNext(undefined)).toBe("/");
    expect(safeNext(null)).toBe("/");
    expect(safeNext(42)).toBe("/");
  });
});
