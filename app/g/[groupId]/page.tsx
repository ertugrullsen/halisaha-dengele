import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect, unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { getGroupAccess, getUser } from "@/lib/auth";
import { getRecentMatches, type MatchSummary } from "@/lib/matches";
import { isUuid } from "@/lib/player-delete";
import { getPlayers } from "@/lib/players";
import type { Player } from "@/lib/balance";
import { AddPlayerForm } from "../../add-player-form";
import { PlayerList } from "../../player-list";
import { RecentMatches } from "../../recent-matches";
import { Section } from "../../section";
import { SignOutButton } from "../../sign-out-button";
import { TeamBuilder } from "../../team-builder";
import { ThemeToggle } from "../../theme-toggle";
import { InviteLink } from "../invite-link";

export const metadata: Metadata = { title: "Grup | Halı Saha Dengele" };

type Params = Promise<{ groupId: string }>;

export default function GroupPage({ params }: { params: Params }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-6 sm:py-10">
      <Suspense fallback={<LoadingSections />}>
        <GroupContent params={params} />
      </Suspense>
    </main>
  );
}

async function GroupContent({ params }: { params: Params }) {
  const { groupId } = await params;
  if (!isUuid(groupId)) notFound();

  const user = await getUser();
  if (!user) redirect(`/giris?next=${encodeURIComponent(`/g/${groupId}`)}`);

  const access = await getGroupAccess(groupId, user.id);
  if (!access) notFound();
  const canEdit = access.role === "organizer";

  return (
    <>
      <header className="mb-2">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm font-medium text-emerald-700">
          <Link href="/gruplar" className="hover:underline">
            ← Gruplarım
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/ekip" className="hover:underline">
              Ekip
            </Link>
            <ThemeToggle />
            <SignOutButton />
          </nav>
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">⚽ {access.name}</h1>
        <p className="mt-1 text-zinc-600">
          {canEdit
            ? "Organizatörsünüz: oyuncu ekleyebilir, takım kurabilir ve maç sonucu girebilirsiniz."
            : "İzleyicisiniz: takımları kurup paylaşabilirsiniz, oyuncu ve maç kaydı yalnızca organizatörlerde."}
        </p>
      </header>

      {canEdit && access.inviteCode && <InviteLink code={access.inviteCode} />}

      <Suspense fallback={<LoadingSections />}>
        <PlayerSections groupId={groupId} canEdit={canEdit} />
      </Suspense>

      <Section step={4} title="Son maçlar">
        <Suspense fallback={<div className="h-32 animate-pulse rounded-lg bg-zinc-100" />}>
          <RecentMatchesSection groupId={groupId} canEdit={canEdit} />
        </Suspense>
      </Section>
    </>
  );
}

async function PlayerSections({ groupId, canEdit }: { groupId: string; canEdit: boolean }) {
  let players: Player[];
  try {
    players = await getPlayers(groupId);
  } catch (error) {
    // Next.js'in prerender sinyallerini (ör. connection()) yutma.
    unstable_rethrow(error);
    console.error(error);
    return (
      <Section step={1} title="Oyuncular">
        {canEdit && <AddPlayerForm groupId={groupId} />}
        <p role="alert" className="mt-4 text-sm text-red-700">
          Oyuncular yüklenemedi. Lütfen sayfayı yenileyin.
        </p>
      </Section>
    );
  }

  return (
    <>
      <Section step={1} title="Oyuncular">
        {canEdit && <AddPlayerForm groupId={groupId} />}
        <PlayerList players={players} groupId={groupId} canEdit={canEdit} />
      </Section>
      <TeamBuilder players={players} groupId={groupId} canEdit={canEdit} />
    </>
  );
}

async function RecentMatchesSection({ groupId, canEdit }: { groupId: string; canEdit: boolean }) {
  let matches: MatchSummary[];
  try {
    matches = await getRecentMatches(groupId);
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    return (
      <p role="alert" className="text-sm text-red-700">
        Maçlar yüklenemedi. Lütfen sayfayı yenileyin.
      </p>
    );
  }
  return <RecentMatches matches={matches} groupId={groupId} canEdit={canEdit} />;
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
