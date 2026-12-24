import { describe, expect, it } from "vitest";
import { adminToken, isValidToken } from "./admin-token";

describe("yönetici anahtarı", () => {
  it("doğru şifrenin anahtarını kabul eder", () => {
    expect(isValidToken(adminToken("gizli-sifre"), "gizli-sifre")).toBe(true);
  });

  it("yanlış, boş ya da eski anahtarı reddeder", () => {
    expect(isValidToken(adminToken("eski"), "yeni")).toBe(false);
    expect(isValidToken("abc", "yeni")).toBe(false);
    expect(isValidToken(undefined, "yeni")).toBe(false);
  });

  it("şifre tanımlı değilse herkesi reddeder", () => {
    expect(isValidToken(adminToken(""), undefined)).toBe(false);
    expect(isValidToken(adminToken(""), "")).toBe(false);
  });
});
