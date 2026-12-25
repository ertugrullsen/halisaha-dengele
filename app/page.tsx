import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getUser, listGroups } from "@/lib/auth";
import { ThemeToggle } from "./theme-toggle";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-6 sm:py-10">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-zinc-100" />}>
        <HomeContent />
      </Suspense>
    </main>
  );
}

async function HomeContent() {
  const user = await getUser();
  if (user) {
    // Tek grubu olan doğrudan o gruba gider.
    const groups = await listGroups(user.id);
    if (groups.length === 1) redirect(`/g/${groups[0].id}`);
    redirect("/gruplar");
  }

  return (
    <>
      <nav className="flex justify-end gap-4 text-sm font-medium text-emerald-700">
        <Link href="/ekip" className="hover:underline">
          Ekip
        </Link>
        <ThemeToggle />
      </nav>
      <header>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">⚽ Halı Saha Dengele</h1>
        <p className="mt-3 text-lg text-zinc-600">
          Halı saha grubunuz için dengeli takım kurucu. Oyuncu puanlarına göre iki eşit takım çıkarır,
          maç sonucuna göre puanları kendisi günceller.
        </p>
      </header>
      <ul className="flex flex-col gap-3">
        {[
          ["⚖️", "Dengeli takımlar", "Puan farkı en az olan kadrolar, istersen başka seçenekler de."],
          ["📈", "Otomatik puan", "Maç sonucunu girin, oyuncu puanları Elo yöntemiyle güncellensin."],
          ["💬", "WhatsApp'a hazır", "Kadroyu metin ya da resim olarak tek tuşla gruba gönderin."],
        ].map(([icon, title, text]) => (
          <li
            key={title}
            className="flex gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <span className="text-2xl" aria-hidden="true">
              {icon}
            </span>
            <div>
              <p className="font-semibold">{title}</p>
              <p className="text-sm text-zinc-600">{text}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 sm:grid-cols-2">
        <Link
          href="/giris?mod=kayit"
          className="flex min-h-12 items-center justify-center rounded-lg bg-emerald-700 px-4 font-semibold text-white hover:bg-emerald-800"
        >
          Kayıt ol
        </Link>
        <Link
          href="/giris"
          className="flex min-h-12 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 font-semibold text-zinc-800 hover:bg-zinc-50"
        >
          Giriş yap
        </Link>
      </div>
    </>
  );
}
