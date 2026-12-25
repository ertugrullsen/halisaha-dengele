"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type JoinState = { error?: string };

export async function joinGroup(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const code = String(formData.get("code") ?? "").trim();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/giris?mod=kayit&next=${encodeURIComponent(`/katil/${code}`)}`);

  const { data, error } = await supabase.rpc("join_group", { p_code: code });
  if (error) {
    console.error("Gruba katılınamadı:", error);
    return { error: error.code === "P0001" ? error.message : "Gruba katılınamadı. Lütfen tekrar deneyin." };
  }
  redirect(`/g/${data}`);
}
