import { describe, expect, it } from "vitest";
import { deleteConfirmationMessage, deleteOutcomeMessage, isUuid } from "./player-delete";

describe("isUuid", () => {
  it("geçerli UUID'leri kabul eder (büyük/küçük harf fark etmez)", () => {
    expect(isUuid("3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9c")).toBe(true);
    expect(isUuid("3F2B8C1E-9A4D-4E7B-8C2A-1D5E6F7A8B9C")).toBe(true);
  });

  it("geçersiz değerleri reddeder", () => {
    expect(isUuid("")).toBe(false);
    expect(isUuid("abc")).toBe(false);
    expect(isUuid("3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9")).toBe(false);
    expect(isUuid(" 3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9c")).toBe(false);
    expect(isUuid(null)).toBe(false);
    expect(isUuid(123)).toBe(false);
    expect(isUuid(undefined)).toBe(false);
  });
});

describe("deleteConfirmationMessage", () => {
  it("oyuncunun adını içerir ve maç geçmişinin korunacağını söyler", () => {
    const message = deleteConfirmationMessage("Ali Yılmaz");
    expect(message).toContain('"Ali Yılmaz"');
    expect(message).toContain("silinsin mi?");
    expect(message).toContain("geçmiş maç");
  });
});

describe("deleteOutcomeMessage", () => {
  it("tamamen silinen oyuncu için mesaj döner", () => {
    expect(deleteOutcomeMessage("deleted", "Ali")).toBe('"Ali" silindi.');
  });

  it("maç geçmişi olan oyuncu için geçmişin korunduğunu söyler", () => {
    expect(deleteOutcomeMessage("archived", "Ali")).toBe(
      '"Ali" silindi. Geçmiş maçlarda adı görünmeye devam edecek.',
    );
  });

  it("bilinmeyen sonuçta null döner", () => {
    expect(deleteOutcomeMessage("other", "Ali")).toBeNull();
    expect(deleteOutcomeMessage(null, "Ali")).toBeNull();
    expect(deleteOutcomeMessage(undefined, "Ali")).toBeNull();
  });
});
