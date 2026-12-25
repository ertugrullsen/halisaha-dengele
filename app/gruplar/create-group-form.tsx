"use client";

import { useActionState } from "react";
import { createGroup, type GroupState } from "./actions";

export function CreateGroupForm() {
  const [state, action, pending] = useActionState<GroupState, FormData>(createGroup, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="group-name" className="text-sm font-medium text-zinc-700">
        Yeni grup
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="group-name"
          name="name"
          type="text"
          required
          maxLength={60}
          autoComplete="off"
          placeholder="Örn. Cuma Akşamı Halı Saha"
          className="min-h-11 min-w-0 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 sm:flex-1"
        />
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 shrink-0 rounded-lg bg-emerald-700 px-4 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {pending ? "Oluşturuluyor…" : "Grup oluştur"}
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
