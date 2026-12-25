"use client";

import { useState, useTransition } from "react";
import type { Player } from "@/lib/balance";
import { deleteConfirmationMessage } from "@/lib/player-delete";
import { MAX_RATING, MIN_RATING } from "@/lib/rating";
import { deletePlayer, updatePlayerRating } from "./actions";

export function PlayerList({
  players,
  groupId,
  canEdit,
}: {
  players: Player[];
  groupId: string;
  canEdit: boolean;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);
  const [, startTransition] = useTransition();

  function handleDelete(player: Player) {
    if (!window.confirm(deleteConfirmationMessage(player.name))) return;
    setFeedback(null);
    setDeletingId(player.id);
    startTransition(async () => {
      const result = await deletePlayer(groupId, player.id, player.name);
      setDeletingId(null);
      setFeedback(
        "error" in result
          ? { text: result.error, isError: true }
          : { text: result.message, isError: false },
      );
    });
  }

  const feedbackMessage = feedback && (
    <p
      role={feedback.isError ? "alert" : "status"}
      className={`mb-2 text-sm ${feedback.isError ? "text-red-700" : "text-emerald-700"}`}
    >
      {feedback.text}
    </p>
  );

  if (players.length === 0) {
    return (
      <div className="mt-4">
        {feedbackMessage}
        <p className="text-sm text-zinc-500">
          {canEdit ? "Henüz oyuncu yok. İlk oyuncuyu yukarıdan ekleyin." : "Bu grupta henüz oyuncu yok."}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-5">
      <h3 className="mb-2 text-sm font-medium text-zinc-700">
        Oyuncu listesi <span className="text-zinc-500">({players.length})</span>
      </h3>
      {feedbackMessage}
      <ol className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
        {players.map((player, i) => (
          <li key={player.id} className="px-3 py-2">
            {editingId === player.id ? (
              <EditRatingRow
                groupId={groupId}
                player={player}
                onDone={() => setEditingId(null)}
              />
            ) : (
              <div className="flex min-h-9 items-center gap-3">
                <span className="w-6 text-right text-sm tabular-nums text-zinc-400">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{player.name}</span>
                <span className="font-semibold tabular-nums">{player.rating}</span>
                {canEdit && (
                  <>
                <button
                  type="button"
                  onClick={() => setEditingId(player.id)}
                  aria-label={`${player.name} puanını düzenle`}
                  className="min-h-9 rounded-md px-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  Düzenle
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(player)}
                  disabled={deletingId !== null}
                  aria-label={`${player.name} oyuncusunu sil`}
                  className="min-h-9 rounded-md px-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  {deletingId === player.id ? "Siliniyor…" : "Sil"}
                </button>
                  </>
                )}
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function EditRatingRow({
  groupId,
  player,
  onDone,
}: {
  groupId: string;
  player: Player;
  onDone: () => void;
}) {
  const [value, setValue] = useState(String(player.rating));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputId = `rating-${player.id}`;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (value.trim() === String(player.rating)) {
      onDone();
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await updatePlayerRating(groupId, player.id, value);
      if (result.error) setError(result.error);
      else onDone();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if (e.key === "Escape") onDone();
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={inputId} className="min-w-0 flex-1 truncate">
          {player.name}
        </label>
        <div className="flex items-center gap-2">
          <input
            id={inputId}
            type="number"
            inputMode="numeric"
            min={MIN_RATING}
            max={MAX_RATING}
            step={1}
            required
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
            className="min-h-9 w-24 rounded-md border border-zinc-300 px-2 text-right text-base tabular-nums outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
          />
          <button
            type="submit"
            disabled={pending}
            className="min-h-9 rounded-md bg-emerald-700 px-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {pending ? "Kaydediliyor…" : "Kaydet"}
          </button>
          <button
            type="button"
            onClick={onDone}
            disabled={pending}
            className="min-h-9 rounded-md px-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
          >
            İptal
          </button>
        </div>
      </div>
      {error && (
        <p id={`${inputId}-error`} role="alert" className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
