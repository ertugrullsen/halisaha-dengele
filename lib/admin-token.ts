import { createHmac, timingSafeEqual } from "node:crypto";

/** Çerezde şifrenin kendisi değil, ondan türetilen bu değer saklanır. */
export function adminToken(password: string): string {
  return createHmac("sha256", password).update("halisaha-admin").digest("hex");
}

/** Şifre tanımlı değilse hiçbir değer geçerli sayılmaz. */
export function isValidToken(token: string | undefined, password: string | undefined): boolean {
  if (!token || !password) return false;
  const expected = Buffer.from(adminToken(password));
  const given = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
