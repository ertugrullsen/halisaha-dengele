import { describe, expect, it } from "vitest";
import { authErrorMessage } from "./auth-errors";

describe("authErrorMessage", () => {
  it("bilinen kodları Türkçe mesaja çevirir", () => {
    expect(authErrorMessage({ code: "invalid_credentials" })).toContain("yanlış");
    expect(authErrorMessage({ code: "user_already_exists" })).toContain("zaten");
    expect(authErrorMessage({ code: "over_request_rate_limit" })).toContain("bekleyip");
  });

  it("bilinmeyen kodda genel mesaj verir, ham hatayı sızdırmaz", () => {
    const message = authErrorMessage({ code: "garip_bir_hata" });
    expect(message).toContain("tekrar deneyin");
    expect(message).not.toContain("garip");
    expect(authErrorMessage({})).toBe(message);
  });
});
