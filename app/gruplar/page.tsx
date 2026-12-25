import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getUser, listGroups, type Role } from "@/lib/auth";
import { SignOutButton } from "../sign-out-button";
import { ThemeToggle } from "../theme-toggle";
import { CreateGroupForm } from "./create-group-form";

export const metadata: Metadata = { title: "Gruplarım | Halı Saha Dengele" };

const ROLE_LABEL: Record<Role, string> = { organizer: "Organizatör", viewer: "İzleyici" };

export default function GroupsPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-6 sm:py-10">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-zinc-100" />}>
        <GroupsContent />
      </Suspense>
    </main>
  );
}

async function GroupsContent() {
  const user = await getUser();
  if (!user) redirect("/giris?next=%2Fgruplar");
  const groups = await listGroups(user.id);

  return (
    <>
      <header>
        <nav className="flex justify-end gap-4 text-sm font-medium text-emerald-700">
          <Link href="/ekip" className="hover:underline">
            Ekip
          </Link>
          <ThemeToggle />
          <SignOutButton />
        </nav>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">⚽ Gruplarım</h1>
        <p className="mt-1 text-zinc-600">
          Her grubun oyuncuları, puanları ve maçları ayrıdır. Başka bir grubun verisini görmezsiniz.
        </p>
      </header>

      {groups.length > 0 && (
        <ul className="flex flex-col gap-3">
          {groups.map((group) => (
            <li key={group.id}>
              <Link
                href={`/g/${group.id}`}
                className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm hover:border-emerald-600"
              >
                <span className="min-w-0 truncate text-lg font-semibold">{group.name}</span>
                <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600">
                  {ROLE_LABEL[group.role]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5">
        {groups.length === 0 && (
          <p className="mb-4 text-sm text-zinc-600">
            Henüz bir grubunuz yok. Yeni bir grup oluşturun ya da size gönderilen davet bağlantısına
            tıklayın.
          </p>
        )}
        <CreateGroupForm />
      </section>
    </>
  );
}
