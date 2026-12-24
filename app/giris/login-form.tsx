"use client";

import { useActionState } from "react";
import { login, logout, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <>
      <form action={action} className="mt-4 flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Şifre
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
            className="min-h-12 rounded-lg border border-zinc-300 bg-white px-3 text-base"
          />
        </label>
        {state.error && (
          <p role="alert" className="text-sm text-red-700">
            {state.error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 rounded-lg bg-emerald-700 px-4 font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Kontrol ediliyor…" : "Giriş yap"}
        </button>
      </form>
      <form action={logout} className="mt-6">
        <button type="submit" className="text-sm text-zinc-600 underline">
          Bu cihazdan çıkış yap
        </button>
      </form>
    </>
  );
}
