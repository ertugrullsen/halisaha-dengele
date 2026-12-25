import { createClient } from "./supabase/server";

export type Role = "organizer" | "viewer";

export type GroupLink = { id: string; name: string; role: Role };
export type GroupAccess = GroupLink & { inviteCode: string };

/** Giriş yapmış kullanıcı; yoksa null. Oturumu Supabase sunucusunda doğrular. */
export async function getUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

type MembershipRow = {
  role: Role;
  // Çoka-bir ilişki: Supabase tek nesne döndürür (tip üretilmediği için cast ediliyor).
  groups: { id: string; name: string; invite_code?: string } | null;
};

/** Kullanıcının üye olduğu gruplar, ada göre sıralı. */
export async function listGroups(userId: string): Promise<GroupLink[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("group_members")
    .select("role, groups(id, name)")
    .eq("user_id", userId);
  if (error) throw new Error(`Gruplar okunamadı: ${error.message}`);

  return (data as unknown as MembershipRow[])
    .filter((row) => row.groups)
    .map((row) => ({ id: row.groups!.id, name: row.groups!.name, role: row.role }))
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

/** Kullanıcı bu grubun üyesiyse grup bilgisi ve rolü; değilse null. */
export async function getGroupAccess(groupId: string, userId: string): Promise<GroupAccess | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("group_members")
    .select("role, groups(id, name, invite_code)")
    .eq("group_id", groupId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Grup okunamadı: ${error.message}`);

  const row = data as unknown as MembershipRow | null;
  if (!row?.groups) return null;
  return {
    id: row.groups.id,
    name: row.groups.name,
    role: row.role,
    inviteCode: row.groups.invite_code ?? "",
  };
}
