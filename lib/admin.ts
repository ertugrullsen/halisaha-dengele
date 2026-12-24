import { cookies } from "next/headers";
import { isValidToken } from "./admin-token";

export const ADMIN_COOKIE = "admin";
export const ADMIN_REQUIRED = "Bu işlem için yönetici girişi gerekli (sayfanın üstündeki “Yönetici”).";

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return isValidToken(store.get(ADMIN_COOKIE)?.value, process.env.ADMIN_PASSWORD);
}
