import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getUser } from "@/lib/auth";
import { JoinForm } from "../join-form";

export const metadata: Metadata = { title: "Gruba katıl | Halı Saha Dengele" };

const INVITE_CODE_PATTERN = /^[0-9a-f]{32}$/;

export default function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-10">
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-zinc-100" />}>
        <JoinContent params={params} />
      </Suspense>
    </main>
  );
}

async function JoinContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!INVITE_CODE_PATTERN.test(code)) notFound();

  const user = await getUser();
  if (!user) redirect(`/giris?mod=kayit&next=${encodeURIComponent(`/katil/${code}`)}`);

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Gruba davet edildiniz</h1>
      <p className="mt-2 text-zinc-600">
        Katılınca grubun oyuncularını, puanlarını ve maçlarını görebilir, takımları kurup
        paylaşabilirsiniz. Oyuncu eklemek ve maç kaydetmek organizatörlere aittir.
      </p>
      <JoinForm code={code} />
      <Link href="/gruplar" className="mt-4 inline-block text-sm text-zinc-600 underline">
        Vazgeç
      </Link>
    </>
  );
}
