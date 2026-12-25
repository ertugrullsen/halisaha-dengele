"use client";

import { useState, useTransition } from "react";
import type { Player, Teams } from "@/lib/balance";
import { MAX_PLAYERS } from "@/lib/balance";
import { teamsShareText, whatsappUrl } from "@/lib/share";
import { shareLineupImage } from "@/lib/share-image";
import { buildTeams, saveMatch } from "./actions";
import { Section } from "./section";

const totalRating = (team: Player[]) =>
  team.reduce((sum, p) => sum + p.rating, 0);

export function TeamBuilder({
  players,
  groupId,
  canEdit,
}: {
  players: Player[];
  groupId: string;
  canEdit: boolean;
}) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [options, setOptions] = useState<Teams[]>([]);
  const [optionIndex, setOptionIndex] = useState(0);
  const teams: Teams | null = options[optionIndex] ?? null;
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [saving, startSaving] = useTransition();
  const [saved, setSaved] = useState(false);

  // Silinmiş ya da artık listede olmayan oyuncuları sayma.
  const selectedIds = players
    .filter((p) => selected.has(p.id))
    .map((p) => p.id);
  const count = selectedIds.length;

  function updateSelection(next: Set<string>) {
    setSelected(next);
    setOptions([]);
    setError(null);
    setSaved(false);
  }

  function toggle(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    updateSelection(next);
  }

  function handleBuild() {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await buildTeams(groupId, selectedIds);
      if ("error" in result) {
        setOptions([]);
        setError(result.error);
      } else {
        setOptions(result.options);
        setOptionIndex(0);
      }
    });
  }

  function handleSave() {
    if (!teams) return;
    setError(null);
    startSaving(async () => {
      const result = await saveMatch(
        groupId,
        teams.teamA.map((p) => p.id),
        teams.teamB.map((p) => p.id),
      );
      if (result.error) {
        setError(result.error);
      } else {
        setSelected(new Set());
        setOptions([]);
        setSaved(true);
      }
    });
  }

  // Takımlar kurulduktan sonra bir oyuncunun puanı değiştiyse sonuç eskidir.
  const currentRatings = new Map(players.map((p) => [p.id, p.rating]));
  const teamsOutdated =
    teams !== null &&
    [...teams.teamA, ...teams.teamB].some(
      (p) => currentRatings.get(p.id) !== p.rating,
    );

  const canBuild = count >= 2 && count <= MAX_PLAYERS && !pending && !saving;

  return (
    <>
      <Section step={2} title="Maça gelenler">
        {players.length === 0 ? (
          <p className="text-sm text-zinc-500">
            {canEdit ? "Önce oyuncu ekleyin." : "Grupta henüz oyuncu yok."}
          </p>
        ) : (
          <>
            <div className="mb-3 flex items-center justify-between gap-2 text-sm">
              <span className="text-zinc-600">
                <strong className="text-zinc-900">{count}</strong> oyuncu
                seçildi
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() =>
                    updateSelection(new Set(players.map((p) => p.id)))
                  }
                  className="min-h-9 rounded-md px-2 font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  Tümünü seç
                </button>
                <button
                  type="button"
                  onClick={() => updateSelection(new Set())}
                  disabled={count === 0}
                  className="min-h-9 rounded-md px-2 font-medium text-zinc-600 hover:bg-zinc-100 disabled:opacity-40"
                >
                  Temizle
                </button>
              </div>
            </div>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {players.map((player) => {
                const checked = selected.has(player.id);
                return (
                  <li key={player.id}>
                    <label
                      className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3 transition-colors ${
                        checked
                          ? "border-emerald-600 bg-emerald-50"
                          : "border-zinc-200 bg-white hover:bg-zinc-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(player.id)}
                        className="size-5 accent-emerald-700"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {player.name}
                      </span>
                      <span className="text-sm tabular-nums text-zinc-500">
                        {player.rating}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
            {count > MAX_PLAYERS && (
              <p className="mt-2 text-sm text-red-700">
                En fazla {MAX_PLAYERS} oyuncu seçebilirsiniz.
              </p>
            )}
          </>
        )}
      </Section>

      <Section step={3} title="Takımlar">
        <button
          type="button"
          onClick={handleBuild}
          disabled={!canBuild}
          className="min-h-12 w-full rounded-lg bg-emerald-700 px-4 text-lg font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Takımlar kuruluyor…" : "Takımları Kur"}
        </button>
        {count < 2 && (
          <p className="mt-2 text-center text-sm text-zinc-500">
            Takım kurmak için en az 2 oyuncu seçin.
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {teamsOutdated && (
          <p
            role="status"
            className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800"
          >
            Bazı oyuncuların puanı değişti. Güncel puanlarla takımları yeniden
            kurun.
          </p>
        )}
        {saved && (
          <p
            role="status"
            className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
          >
            Maç kaydedildi. Skoru aşağıdaki &quot;Son maçlar&quot; bölümünden
            girebilirsiniz.
          </p>
        )}
        {teams && (
          <>
            <TeamsResult teams={teams} />
            {options.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setOptionIndex((optionIndex + 1) % options.length);
                  setError(null);
                }}
                disabled={saving || pending}
                className="mt-4 min-h-12 w-full rounded-lg border border-zinc-300 px-4 font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
              >
                🔀 Başka kadro öner ({optionIndex + 1}/{options.length})
              </button>
            )}
            {!teamsOutdated && (
              <>
                <a
                  href={whatsappUrl(teamsShareText(teams))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex min-h-12 w-full items-center justify-center rounded-lg bg-green-700 px-4 font-semibold text-white hover:bg-green-800"
                >
                  WhatsApp&apos;ta paylaş
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    shareLineupImage(teams).catch(() =>
                      setError("Resim oluşturulamadı."),
                    );
                  }}
                  className="mt-4 min-h-12 w-full rounded-lg border border-zinc-300 px-4 font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  🖼️ Resim olarak paylaş
                </button>
              </>
            )}
            {canEdit && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || pending || teamsOutdated}
              className="mt-4 min-h-12 w-full rounded-lg border-2 border-emerald-700 px-4 text-lg font-semibold text-emerald-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Kaydediliyor…" : "Maçı Kaydet"}
            </button>
            )}
          </>
        )}
      </Section>
    </>
  );
}

function TeamsResult({ teams }: { teams: Teams }) {
  const totalA = totalRating(teams.teamA);
  const totalB = totalRating(teams.teamB);

  return (
    <div className="mt-4" aria-live="polite">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TeamCard
          name="A Takımı"
          team={teams.teamA}
          total={totalA}
          accent="emerald"
        />
        <TeamCard
          name="B Takımı"
          team={teams.teamB}
          total={totalB}
          accent="sky"
        />
      </div>
      <p className="mt-3 text-center text-sm text-zinc-600">
        Puan farkı:{" "}
        <strong className="tabular-nums text-zinc-900">
          {Math.abs(totalA - totalB)}
        </strong>
      </p>
    </div>
  );
}

function TeamCard({
  name,
  team,
  total,
  accent,
}: {
  name: string;
  team: Player[];
  total: number;
  accent: "emerald" | "sky";
}) {
  const header = accent === "emerald" ? "bg-emerald-700" : "bg-sky-700";
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
      <div
        className={`flex items-baseline justify-between px-4 py-2 text-white ${header}`}
      >
        <h3 className="font-semibold">
          {name}{" "}
          <span className="font-normal opacity-80">({team.length} kişi)</span>
        </h3>
        <span className="tabular-nums">
          <span className="text-sm opacity-80">Toplam </span>
          <strong>{total}</strong>
        </span>
      </div>
      <ul className="divide-y divide-zinc-100">
        {team.map((player) => (
          <li key={player.id} className="flex justify-between gap-2 px-4 py-2">
            <span className="min-w-0 truncate">{player.name}</span>
            <span className="tabular-nums text-zinc-500">{player.rating}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
