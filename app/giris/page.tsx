import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getUser } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import { AuthForm } from "./auth-form";

export const metadata: Metadata = { title: "Giriş | Halı Saha Dengele" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-10">
      <Link href="/" className="text-sm font-medium text-emerald-700 hover:underline">
        ← Ana sayfa
      </Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Halı Saha Dengele</h1>
      <Suspense fallback={<div className="mt-4 h-72 animate-pulse rounded-xl bg-zinc-100" />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = safeNext(first(params.next));
  if (await getUser()) redirect(next);
  return <AuthForm next={next} initialMode={first(params.mod) === "kayit" ? "signup" : "login"} />;
}
