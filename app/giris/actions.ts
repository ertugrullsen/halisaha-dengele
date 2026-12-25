"use server";

import { redirect } from "next/navigation";
import { authErrorMessage } from "@/lib/auth-errors";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; info?: string };

const MIN_PASSWORD_LENGTH = 8;
const MAX_DISPLAY_NAME_LENGTH = 40;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = text(formData, "email").trim();
  const password = text(formData, "password");
  if (!email || !password) return { error: "E-posta ve şifre gerekli." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error("Giriş yapılamadı:", error.code);
    return { error: authErrorMessage(error) };
  }
  redirect(safeNext(formData.get("next")));
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = text(formData, "email").trim();
  const password = text(formData, "password");
  const displayName = text(formData, "displayName").trim().replace(/\s+/g, " ");

  if (!displayName) return { error: "Görünen ad boş olamaz." };
  if (displayName.length > MAX_DISPLAY_NAME_LENGTH) {
    return { error: `Görünen ad en fazla ${MAX_DISPLAY_NAME_LENGTH} karakter olabilir.` };
  }
  if (!EMAIL_PATTERN.test(email)) return { error: "E-posta adresi geçerli görünmüyor." };
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalı.` };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });
  if (error) {
    console.error("Kayıt olunamadı:", error.code);
    return { error: authErrorMessage(error) };
  }
  // E-posta doğrulaması açıksa oturum hemen açılmaz.
  if (!data.session) {
    return {
      info: "Hesabınız oluşturuldu. E-postanıza gelen bağlantıya basarak doğrulayın, sonra giriş yapın.",
    };
  }
  redirect(safeNext(formData.get("next")));
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
