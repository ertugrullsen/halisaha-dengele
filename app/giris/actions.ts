"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE } from "@/lib/admin";
import { adminToken, isValidToken } from "@/lib/admin-token";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return { error: "Sunucuda ADMIN_PASSWORD tanımlı değil." };

  const token = adminToken(String(formData.get("password") ?? ""));
  if (!isValidToken(token, password)) {
    // Art arda denemeyi yavaşlatır.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { error: "Şifre yanlış." };
  }

  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
  redirect("/");
}

export async function logout(): Promise<void> {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/");
}
