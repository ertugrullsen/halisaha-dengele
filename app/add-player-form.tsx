"use client";

import { useActionState } from "react";
import { addPlayer, type AddPlayerState } from "./actions";

export function AddPlayerForm() {
  const [state, formAction, pending] = useActionState<AddPlayerState, FormData>(addPlayer, {});

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <label htmlFor="player-name" className="text-sm font-medium text-zinc-700">
        Yeni oyuncu
      </label>
      <div className="flex gap-2">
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
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 shrink-0 rounded-lg bg-emerald-700 px-4 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {pending ? "Ekleniyor…" : "Ekle"}
        </button>
      </div>
      <p className="text-xs text-zinc-500">Yeni oyuncular 1000 puanla başlar.</p>
      {state.error && (
        <p id="player-name-error" role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
