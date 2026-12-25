import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ortam değişkenleri tanımlı olmalı (.env.local).",
  );
}

/**
 * İstek başına bir Supabase istemcisi. Oturum çerezlerden okunur; bu yüzden
 * veritabanı kuralları (RLS) giriş yapan kullanıcıya göre çalışır.
 * Yalnızca sunucu kodunda (Server Component, Server Action) kullanılır.
 */
export async function createClient() {
  const store = await cookies();
  return createServerClient(url!, key!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Component'ten çağrıldı, çerez yazılamaz. Oturumu proxy.ts yeniler.
        }
      },
    },
  });
}
