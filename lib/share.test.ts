import { describe, expect, it } from "vitest";
import { teamsShareText, whatsappUrl } from "./share";

describe("WhatsApp paylaşımı", () => {
  const text = teamsShareText({
    teamA: [{ id: "1", name: "Ali", rating: 1234 }],
    teamB: [{ id: "2", name: "Veli & Can", rating: 987 }],
  });

  it("iki takımın isimlerini yazar, puanları yazmaz", () => {
    expect(text).toContain("1. Ali");
    expect(text).toContain("1. Veli & Can");
    expect(text).not.toMatch(/1234|987/);
  });

  it("metni bağlantıda eksiksiz kodlar", () => {
    expect(new URL(whatsappUrl(text)).searchParams.get("text")).toBe(text);
  });
});
