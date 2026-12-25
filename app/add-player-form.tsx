"use client";

import { useActionState } from "react";
import { LEVELS } from "@/lib/rating";
import { addPlayer, type AddPlayerState } from "./actions";

const fieldClass =
  "min-h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20";

export function AddPlayerForm({ groupId }: { groupId: string }) {
  const [state, formAction, pending] = useActionState<AddPlayerState, FormData>(addPlayer, {});

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="groupId" value={groupId} />
      <h3 className="text-sm font-medium text-zinc-700">Yeni oyuncu</h3>
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="player-name" className="sr-only">
          Oyuncu adı
        </label>
        <input
          id="player-name"
          name="name"
          type="text"
          required
          maxLength={50}
          autoComplete="off"
          placeholder="Oyuncu adı"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "player-name-error" : undefined}
          className={`${fieldClass} min-w-0 sm:flex-1`}
        />
        <div className="flex gap-2">
          <label htmlFor="player-level" className="sr-only">
            Seviye (isteğe bağlı)
          </label>
          <select id="player-level" name="level" defaultValue="" className={`${fieldClass} min-w-0 flex-1`}>
            <option value="">Seviye (isteğe bağlı)</option>
            {LEVELS.map((level) => (
              <option key={level.rating} value={level.rating}>
                {level.label} — {level.rating}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={pending}
            className="min-h-11 shrink-0 rounded-lg bg-emerald-700 px-4 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {pending ? "Ekleniyor…" : "Ekle"}
          </button>
        </div>
      </div>
      <p className="text-xs text-zinc-500">Seviye seçilmezse oyuncu 1000 puanla başlar.</p>
      {state.error && (
        <p id="player-name-error" role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
