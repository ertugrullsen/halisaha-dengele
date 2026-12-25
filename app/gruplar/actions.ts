"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type GroupState = { error?: string };

const MAX_GROUP_NAME_LENGTH = 60;

export async function createGroup(_prev: GroupState, formData: FormData): Promise<GroupState> {
  const name = String(formData.get("name") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!name) return { error: "Grup adı boş olamaz." };
  if (name.length > MAX_GROUP_NAME_LENGTH) {
    return { error: `Grup adı en fazla ${MAX_GROUP_NAME_LENGTH} karakter olabilir.` };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris?next=%2Fgruplar");

  const { data, error } = await supabase.rpc("create_group", { p_name: name });
  if (error) {
    console.error("Grup oluşturulamadı:", error);
    return { error: error.code === "P0001" ? error.message : "Grup oluşturulamadı. Lütfen tekrar deneyin." };
  }
  redirect(`/g/${data}`);
}
