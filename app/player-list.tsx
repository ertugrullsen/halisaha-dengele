"use client";

import { useState, useTransition } from "react";
import type { Player } from "@/lib/balance";
import { MAX_RATING, MIN_RATING } from "@/lib/rating";
import { updatePlayerRating } from "./actions";

export function PlayerList({ players }: { players: Player[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);

  if (players.length === 0) {
    return (
      <p className="mt-4 text-sm text-zinc-500">Henüz oyuncu yok. İlk oyuncuyu yukarıdan ekleyin.</p>
    );
  }

  return (
    <div className="mt-5">
      <h3 className="mb-2 text-sm font-medium text-zinc-700">
        Oyuncu listesi <span className="text-zinc-500">({players.length})</span>
      </h3>
      <ol className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
        {players.map((player, i) => (
          <li key={player.id} className="px-3 py-2">
            {editingId === player.id ? (
              <EditRatingRow
                player={player}
                onDone={() => setEditingId(null)}
              />
            ) : (
              <div className="flex min-h-9 items-center gap-3">
                <span className="w-6 text-right text-sm tabular-nums text-zinc-400">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{player.name}</span>
                <span className="font-semibold tabular-nums">{player.rating}</span>
                <button
                  type="button"
                  onClick={() => setEditingId(player.id)}
                  aria-label={`${player.name} puanını düzenle`}
                  className="min-h-9 rounded-md px-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  Düzenle
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function EditRatingRow({ player, onDone }: { player: Player; onDone: () => void }) {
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
      const result = await updatePlayerRating(player.id, value);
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
