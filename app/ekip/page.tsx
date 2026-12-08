import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Ekip | Halı Saha Dengele",
  description: "Halı Saha Dengele uygulamasını geliştiren ekip.",
};

const members = [{ name: "Ertuğrul Şen", role: "Ön-Yüz Yazılım Geliştirme" }];

export default function TeamPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-6 sm:py-10">
      <header className="mb-2">
        <Link href="/" className="text-sm font-medium text-emerald-700 hover:underline">
          ← Ana sayfa
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Ekip</h1>
        <p className="mt-1 text-zinc-600">Halı Saha Dengele&apos;yi geliştiren ekip.</p>
      </header>

      <ul className="flex flex-col gap-3">
        {members.map((member) => (
          <li
            key={member.name}
            className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <p className="text-lg font-semibold">{member.name}</p>
            <p className="text-zinc-600">{member.role}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
