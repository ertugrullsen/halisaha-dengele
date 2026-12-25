"use client";

import { useState, useTransition } from "react";
import type { MatchPlayer, MatchStatus, MatchSummary } from "@/lib/matches";
import { MAX_SCORE } from "@/lib/score";
import { cancelMatch, completeMatch, deleteMatch } from "./actions";

// Saat dilimi sabit: sunucu (Vercel, UTC) ve tarayıcı aynı metni üretsin.
const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

const STATUS_LABEL: Record<MatchStatus, { text: string; className: string }> = {
  planned: { text: "Sonuç bekleniyor", className: "bg-amber-100 text-amber-800" },
  completed: { text: "Tamamlandı", className: "bg-emerald-100 text-emerald-800" },
  cancelled: { text: "İptal edildi", className: "bg-zinc-200 text-zinc-600" },
};

export function RecentMatches({
  matches,
  groupId,
  canEdit,
}: {
  matches: MatchSummary[];
  groupId: string;
  canEdit: boolean;
}) {
  if (matches.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        {canEdit
          ? "Henüz kayıtlı maç yok. Takımları kurduktan sonra \"Maçı Kaydet\"e basın."
          : "Henüz kayıtlı maç yok."}
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {matches.map((match) => (
        <li key={match.id}>
          <MatchCard match={match} groupId={groupId} canEdit={canEdit} />
        </li>
      ))}
    </ul>
  );
}

function MatchCard({
  match,
  groupId,
  canEdit,
}: {
  match: MatchSummary;
  groupId: string;
  canEdit: boolean;
}) {
  const status = STATUS_LABEL[match.status];
  const completed = match.status === "completed";

  return (
    <article
      className={`rounded-lg border border-zinc-200 p-3 sm:p-4 ${
        match.status === "cancelled" ? "bg-zinc-50 opacity-75" : "bg-white"
      }`}
    >
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <time dateTime={match.playedAt} className="text-sm text-zinc-600">
          {dateFormat.format(new Date(match.playedAt))}
        </time>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${status.className}`}>
          {status.text}
        </span>
      </header>

      {completed && (
        <p className="mb-3 text-center text-2xl font-bold tabular-nums">
          <span className="text-emerald-700">A</span> {match.teamAScore} – {match.teamBScore}{" "}
          <span className="text-sky-700">B</span>
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Roster title="A Takımı" players={match.teamA} titleClass="text-emerald-700" showChange={completed} />
        <Roster title="B Takımı" players={match.teamB} titleClass="text-sky-700" showChange={completed} />
      </div>

      {canEdit &&
        (match.status === "planned" ? (
          <ResultForm groupId={groupId} matchId={match.id} />
        ) : (
          <DeleteMatchButton groupId={groupId} matchId={match.id} />
        ))}
    </article>
  );
}

function DeleteMatchButton({ groupId, matchId }: { groupId: string; matchId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    if (!window.confirm("Bu maç geçmişten silinsin mi? Oyuncu puanları değişmez.")) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteMatch(groupId, matchId);
      if (result.error) setError(result.error);
    });
  }

  return (
    <div className="mt-3 flex flex-col items-end border-t border-zinc-100 pt-2">
      <button
        type="button"
        onClick={handleDelete}
        disabled={pending}
        className="min-h-9 rounded-md px-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
      >
        {pending ? "Siliniyor…" : "Maçı sil"}
      </button>
      {error && (
        <p role="alert" className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

function Roster({
  title,
  players,
  titleClass,
  showChange,
}: {
  title: string;
  players: MatchPlayer[];
  titleClass: string;
  showChange: boolean;
}) {
  return (
    <div className="min-w-0">
      <h4 className={`mb-1 text-sm font-semibold ${titleClass}`}>{title}</h4>
      <ul className="text-sm">
        {players.map((p) => (
          <li key={p.id} className="flex justify-between gap-1">
            <span className="min-w-0 truncate">{p.name}</span>
            {showChange && p.ratingChange !== null && <RatingChange value={p.ratingChange} />}
          </li>
        ))}
      </ul>
    </div>
  );
}

function RatingChange({ value }: { value: number }) {
  const className = value > 0 ? "text-emerald-700" : value < 0 ? "text-red-700" : "text-zinc-500";
  const text = value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : "0";
  return <span className={`shrink-0 tabular-nums ${className}`}>{text}</span>;
}

function ResultForm({ groupId, matchId }: { groupId: string; matchId: string }) {
  const [scoreA, setScoreA] = useState("");
  const [scoreB, setScoreB] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await completeMatch(groupId, matchId, scoreA, scoreB);
      if (result.error) setError(result.error);
    });
  }

  function handleCancel() {
    if (!window.confirm("Bu maç iptal edilsin mi? Oyuncu puanları değişmez.")) return;
    setError(null);
    startTransition(async () => {
      const result = await cancelMatch(groupId, matchId);
      if (result.error) setError(result.error);
    });
  }

  const scoreInput =
    "min-h-11 w-16 rounded-md border border-zinc-300 text-center text-lg tabular-nums outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20";

  return (
    <form onSubmit={handleSubmit} className="mt-4 border-t border-zinc-100 pt-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <label htmlFor={`score-a-${matchId}`} className="text-sm font-semibold text-emerald-700">
          A
        </label>
        <input
          id={`score-a-${matchId}`}
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_SCORE}
          step={1}
          required
          value={scoreA}
          onChange={(e) => setScoreA(e.target.value)}
          className={scoreInput}
        />
        <span aria-hidden="true">–</span>
        <input
          id={`score-b-${matchId}`}
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_SCORE}
          step={1}
          required
          value={scoreB}
          onChange={(e) => setScoreB(e.target.value)}
          className={scoreInput}
        />
        <label htmlFor={`score-b-${matchId}`} className="text-sm font-semibold text-sky-700">
          B
        </label>
      </div>
      <div className="mt-3 flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 flex-1 rounded-lg bg-emerald-700 px-4 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {pending ? "Kaydediliyor…" : "Sonucu Kaydet"}
        </button>
        <button
          type="button"
          onClick={handleCancel}
          disabled={pending}
          className="min-h-11 rounded-lg px-3 text-sm font-medium text-zinc-600 hover:bg-zinc-100 disabled:opacity-60"
        >
          Maçı iptal et
        </button>
      </div>
      <p className="mt-2 text-center text-xs text-zinc-500">
        Sonuç kaydedilince oyuncu puanları Elo yöntemiyle güncellenir.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
