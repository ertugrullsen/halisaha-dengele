/** Oyuncu silme ile ilgili saf yardımcılar (Next.js ve Supabase'den bağımsız). */

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Değerin bir UUID olup olmadığını denetler (oyuncu id'leri UUID'dir). */
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

/** Sil butonuna basınca gösterilecek onay sorusu. */
export function deleteConfirmationMessage(name: string): string {
  return `"${name}" silinsin mi?\n\nOyuncu listeden kaldırılır; oynadığı geçmiş maç kayıtları korunur.`;
}

/**
 * delete_player RPC'sinin sonucunu kullanıcıya gösterilecek mesaja çevirir.
 * - "deleted":  oyuncunun hiç maçı yoktu, kaydı tamamen silindi.
 * - "archived": oyuncunun maç geçmişi var, kaydı arşivlendi (geçmiş maçlarda görünür).
 * Bilinmeyen bir sonuçta `null` döner.
 */
export function deleteOutcomeMessage(outcome: unknown, name: string): string | null {
  if (outcome === "deleted") return `"${name}" silindi.`;
  if (outcome === "archived") {
    return `"${name}" silindi. Geçmiş maçlarda adı görünmeye devam edecek.`;
  }
  return null;
}
