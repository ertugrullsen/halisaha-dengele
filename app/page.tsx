import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { getPlayers } from "@/lib/players";
import type { Player } from "@/lib/balance";
import { AddPlayerForm } from "./add-player-form";
import { Section } from "./section";
import { TeamBuilder } from "./team-builder";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-6 sm:py-10">
      <header className="mb-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">⚽ Halı Saha Dengele</h1>
        <p className="mt-1 text-zinc-600">
          Oyuncuları ekleyin, maça gelenleri seçin, puanlara göre dengeli iki takım kurun.
        </p>
      </header>

      <Suspense fallback={<LoadingSections />}>
        <PlayerSections />
      </Suspense>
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

function PlayerList({ players }: { players: Player[] }) {
  if (players.length === 0) {
    return <p className="mt-4 text-sm text-zinc-500">Henüz oyuncu yok. İlk oyuncuyu yukarıdan ekleyin.</p>;
  }

  return (
    <div className="mt-5">
      <h3 className="mb-2 text-sm font-medium text-zinc-700">
        Oyuncu listesi <span className="text-zinc-500">({players.length})</span>
      </h3>
      <ol className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
        {players.map((player, i) => (
          <li key={player.id} className="flex items-center gap-3 px-3 py-2">
            <span className="w-6 text-right text-sm tabular-nums text-zinc-400">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate">{player.name}</span>
            <span className="font-semibold tabular-nums">{player.rating}</span>
          </li>
        ))}
      </ol>
    </div>
  );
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
