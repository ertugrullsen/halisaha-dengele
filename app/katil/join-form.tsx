"use client";

import { useActionState } from "react";
import { joinGroup, type JoinState } from "./actions";

export function JoinForm({ code }: { code: string }) {
  const [state, action, pending] = useActionState<JoinState, FormData>(joinGroup, {});
  return (
    <form action={action} className="mt-4 flex flex-col gap-3">
      <input type="hidden" name="code" value={code} />
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-lg bg-emerald-700 px-4 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        {pending ? "Katılınıyor…" : "Gruba katıl"}
      </button>
    </form>
  );
}
