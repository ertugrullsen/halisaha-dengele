import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { getRecentMatches, type MatchSummary } from "@/lib/matches";
import { getPlayers } from "@/lib/players";
import type { Player } from "@/lib/balance";
import { AddPlayerForm } from "./add-player-form";
import { PlayerList } from "./player-list";
import { RecentMatches } from "./recent-matches";
import { Section } from "./section";
import { TeamBuilder } from "./team-builder";
import { ThemeToggle } from "./theme-toggle";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-6 sm:py-10">
      <header className="mb-2">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">⚽ Halı Saha Dengele</h1>
          <nav className="mt-1 flex shrink-0 gap-4 text-sm font-medium text-emerald-700">
            <Link href="/giris" className="hover:underline">
              Yönetici
            </Link>
            <Link href="/ekip" className="hover:underline">
              Ekip
            </Link>
            <ThemeToggle />
          </nav>
        </div>
        <p className="mt-1 text-zinc-600">
          Oyuncuları ekleyin, maça gelenleri seçin, puanlara göre dengeli iki takım kurun. Maç
          sonucunu girince puanlar otomatik güncellenir.
        </p>
      </header>

      <Suspense fallback={<LoadingSections />}>
        <PlayerSections />
      </Suspense>

      <Section step={4} title="Son maçlar">
        <Suspense fallback={<div className="h-32 animate-pulse rounded-lg bg-zinc-100" />}>
          <RecentMatchesSection />
        </Suspense>
      </Section>
    </main>
  );
}

async function PlayerSections() {
  let players: Player[];
  try {
    players = await getPlayers();
  } catch (error) {
    // Next.js'in prerender sinyallerini (ör. connection()) yutma.
    unstable_rethrow(error);
    console.error(error);
    return (
      <Section step={1} title="Oyuncular">
        <AddPlayerForm />
        <p role="alert" className="mt-4 text-sm text-red-700">
          Oyuncular yüklenemedi. Lütfen sayfayı yenileyin.
        </p>
      </Section>
    );
  }

  return (
    <>
      <Section step={1} title="Oyuncular">
        <AddPlayerForm />
        <PlayerList players={players} />
      </Section>
      <TeamBuilder players={players} />
    </>
  );
}

async function RecentMatchesSection() {
  let matches: MatchSummary[];
  try {
    matches = await getRecentMatches();
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    return (
      <p role="alert" className="text-sm text-red-700">
        Maçlar yüklenemedi. Lütfen sayfayı yenileyin.
      </p>
    );
  }
  return <RecentMatches matches={matches} />;
}

function LoadingSections() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Yükleniyor">
      {[1, 2, 3].map((n) => (
        <div key={n} className="h-40 animate-pulse rounded-xl border border-zinc-200 bg-white" />
      ))}
    </div>
  );
}
