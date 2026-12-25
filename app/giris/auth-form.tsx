"use client";

import { useActionState, useState } from "react";
import { signIn, signUp, type AuthState } from "./actions";

const fieldClass =
  "min-h-12 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20";

type Mode = "login" | "signup";

export function AuthForm({ next, initialMode }: { next: string; initialMode: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);

  const tab = (value: Mode, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === value}
      onClick={() => setMode(value)}
      className={`min-h-11 rounded-md px-3 text-sm font-semibold ${
        mode === value ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="mt-4">
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-lg bg-zinc-100 p-1">
        {tab("login", "Giriş yap")}
        {tab("signup", "Kayıt ol")}
      </div>
      {mode === "login" ? <LoginForm next={next} /> : <SignUpForm next={next} />}
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  minLength,
  maxLength,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  minLength?: number;
  maxLength?: number;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <input
        name={name}
        type={type}
        required
        autoComplete={autoComplete}
        minLength={minLength}
        maxLength={maxLength}
        className={fieldClass}
      />
    </label>
  );
}

function Feedback({ state }: { state: AuthState }) {
  if (state.error) {
    return (
      <p role="alert" className="text-sm text-red-700">
        {state.error}
      </p>
    );
  }
  if (state.info) {
    return (
      <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
        {state.info}
      </p>
    );
  }
  return null;
}

function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, {});
  return (
    <form action={action} className="mt-4 flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <Field label="E-posta" name="email" type="email" autoComplete="email" />
      <Field label="Şifre" name="password" type="password" autoComplete="current-password" />
      <Feedback state={state} />
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-lg bg-emerald-700 px-4 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        {pending ? "Giriş yapılıyor…" : "Giriş yap"}
      </button>
    </form>
  );
}

function SignUpForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUp, {});
  return (
    <form action={action} className="mt-4 flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <Field label="Görünen ad" name="displayName" autoComplete="nickname" maxLength={40} />
      <Field label="E-posta" name="email" type="email" autoComplete="email" />
      <Field
        label="Şifre (en az 8 karakter)"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
      />
      <Feedback state={state} />
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-lg bg-emerald-700 px-4 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        {pending ? "Hesap oluşturuluyor…" : "Hesap oluştur"}
      </button>
      <p className="text-xs text-zinc-500">
        Görünen adınız yalnızca grup içinde gösterilir. E-postanız başkalarına görünmez.
      </p>
    </form>
  );
}
