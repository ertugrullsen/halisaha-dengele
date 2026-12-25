"use client";

import { useState } from "react";

export function InviteLink({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => `${window.location.origin}/katil/${code}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Davet bağlantısını kopyalayın:", url());
    }
  }

  function shareOnWhatsApp() {
    const text = `Halı saha grubumuza katıl: ${url()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-semibold">Gruba davet et</h2>
      <p className="mt-1 text-sm text-zinc-600">
        Bağlantıyı açanlar izleyici olarak katılır: oyuncuları ve maçları görür, değiştiremez.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={copy}
          className="min-h-11 flex-1 rounded-lg border border-zinc-300 px-4 font-semibold text-zinc-700 hover:bg-zinc-50"
        >
          {copied ? "Kopyalandı ✓" : "🔗 Bağlantıyı kopyala"}
        </button>
        <button
          type="button"
          onClick={shareOnWhatsApp}
          className="min-h-11 flex-1 rounded-lg bg-green-700 px-4 font-semibold text-white hover:bg-green-800"
        >
          WhatsApp&apos;ta gönder
        </button>
      </div>
    </section>
  );
}
