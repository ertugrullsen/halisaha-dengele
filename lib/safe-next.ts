/**
 * Giriş sonrası yönlendirme yalnızca sitenin kendi yollarına olabilir; aksi hâlde
 * giriş bağlantısı kullanıcıyı başka bir siteye gönderebilirdi.
 */
export function safeNext(value: unknown): string {
  if (typeof value !== "string") return "/";
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  if (/[\u0000-\u001f]/.test(value)) return "/";
  return value;
}
