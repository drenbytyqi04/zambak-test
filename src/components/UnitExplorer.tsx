"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { site } from "@/config/site";
import {
  BUILDINGS,
  STATUS_LABEL,
  floorLabel,
  formatArea,
  type Status,
  type Unit,
} from "@/data/apartments";
import { useUnits } from "@/lib/store";
import { STATUS_STYLE, StatusBadge } from "./StatusBadge";
import { UnitDrawer } from "./UnitDrawer";

type KindFilter = "te-gjitha" | "banese" | "lokal";
const TYPES = ["1+1", "1+2", "1+3"] as const;
const STATUSES: Status[] = ["lire", "rezervuar", "shitur"];
const AREA_RANGES = [
  { id: "all", label: "Çdo sipërfaqe", min: 0, max: Infinity },
  { id: "s", label: "Deri 75 m²", min: 0, max: 75 },
  { id: "m", label: "75–100 m²", min: 75, max: 100 },
  { id: "l", label: "Mbi 100 m²", min: 100, max: Infinity },
];

const chip = (active: boolean) =>
  `rounded-full px-3.5 py-1.5 text-sm transition ring-1 ring-inset ${
    active ? "bg-forest-800 text-sand-50 ring-forest-800" : "bg-white text-ink/80 ring-sand-200 hover:ring-forest-600"
  }`;

export function UnitExplorer() {
  const units = useUnits();
  const [building, setBuilding] = useState<number>(1);
  const [kind, setKind] = useState<KindFilter>("te-gjitha");
  const [types, setTypes] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [area, setArea] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const range = AREA_RANGES.find((r) => r.id === area)!;
  const matches = (u: Unit) =>
    (kind === "te-gjitha" || u.kind === kind) &&
    (types.length === 0 || (u.kind === "banese" && types.includes(u.type))) &&
    (statuses.length === 0 || statuses.includes(u.status)) &&
    u.area >= range.min &&
    u.area < range.max;

  const inBuilding = useMemo(() => units.filter((u) => u.building === building), [units, building]);
  const floors = useMemo(() => {
    const max = site.residentialFloors;
    return Array.from({ length: max + 1 }, (_, i) => max - i).map((f) => ({
      floor: f,
      units: inBuilding.filter((u) => u.floor === f),
    }));
  }, [inBuilding]);

  const list = inBuilding.filter(matches);
  const selected = units.find((u) => u.id === selectedId) ?? null;
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const reset = () => {
    setKind("te-gjitha");
    setTypes([]);
    setStatuses([]);
    setArea("all");
  };

  return (
    <div>
      {/* Objektet */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {BUILDINGS.map((b) => {
          const free = units.filter((u) => u.building === b && u.status === "lire").length;
          const total = units.filter((u) => u.building === b).length;
          const active = b === building;
          return (
            <button
              key={b}
              onClick={() => setBuilding(b)}
              className={`rounded-2xl p-4 text-left ring-1 ring-inset transition ${
                active ? "bg-forest-800 text-sand-50 ring-forest-800" : "bg-white ring-sand-200 hover:ring-forest-600"
              }`}
            >
              <p className="font-serif text-xl">Objekti {b}</p>
              <p className={`mt-1 text-xs ${active ? "text-sand-200" : "text-ink/60"}`}>
                {free} të lira nga {total}
              </p>
            </button>
          );
        })}
      </div>

      {/* Filtrat */}
      <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-sand-100 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 w-20 text-xs uppercase tracking-wider text-ink/50">Lloji</span>
          {(
            [
              ["te-gjitha", "Të gjitha"],
              ["banese", "Banesa"],
              ["lokal", "Lokale"],
            ] as const
          ).map(([k, l]) => (
            <button
            key={k}
            className={chip(kind === k)}
            onClick={() => {
              setKind(k);
              if (k === "lokal") setTypes([]);
            }}
          >
            {l}
          </button>
          ))}
        </div>
        {kind !== "lokal" && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 w-20 text-xs uppercase tracking-wider text-ink/50">Struktura</span>
            {TYPES.map((t) => (
              <button key={t} className={chip(types.includes(t))} onClick={() => setTypes((s) => toggle(s, t))}>{t}</button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 w-20 text-xs uppercase tracking-wider text-ink/50">Statusi</span>
          {STATUSES.map((s) => (
            <button key={s} className={chip(statuses.includes(s))} onClick={() => setStatuses((x) => toggle(x, s))}>
              <span className={`mr-1.5 inline-block size-2 rounded-full ${STATUS_STYLE[s].dot}`} />
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 w-20 text-xs uppercase tracking-wider text-ink/50">Sipërfaqja</span>
          {AREA_RANGES.map((r) => (
            <button key={r.id} className={chip(area === r.id)} onClick={() => setArea(r.id)}>{r.label}</button>
          ))}
          <button onClick={reset} className="ml-auto inline-flex items-center gap-1.5 text-sm text-ink/60 hover:text-ink">
            <RotateCcw size={14} /> Reseto
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        {/* Fasada */}
        <div className="self-start rounded-3xl bg-forest-900 p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between text-sand-100">
            <p className="font-serif text-xl">Objekti {building}</p>
            <div className="flex gap-3 text-xs">
              {STATUSES.map((s) => (
                <span key={s} className="inline-flex items-center gap-1.5">
                  <span className={`size-2.5 rounded-sm ${STATUS_STYLE[s].dot}`} /> {STATUS_LABEL[s]}
                </span>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            {floors.map(({ floor, units: row }) => (
              <div key={floor} className="flex items-stretch gap-1.5">
                <span className="w-10 shrink-0 self-center text-right text-[11px] text-sand-200/70 sm:w-14">
                  {floor === 0 ? "P" : `K${floor}`}
                </span>
                <div className="flex flex-1 gap-1">
                  {row.map((u) => {
                    const on = matches(u);
                    return (
                      <motion.button
                        key={u.id}
                        layout
                        onClick={() => setSelectedId(u.id)}
                        title={`${u.code} · ${formatArea(u.area)} · ${STATUS_LABEL[u.status]}`}
                        style={{ flexGrow: u.area }}
                        className={`min-w-0 basis-0 rounded-md px-1 py-2 text-center text-[10px] leading-tight transition sm:text-xs ${
                          STATUS_STYLE[u.status].cell
                        } ${on ? "" : "opacity-20"} ${floor === 0 ? "py-3" : ""}`}
                      >
                        <span className="block font-semibold">{u.code}</span>
                        <span className="hidden opacity-80 sm:block">{Math.round(u.area)} m²</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-sand-200/60">
            Kliko një njësi për detaje dhe planimetri. Rreshti P = lokalet afariste në përdhesë.
          </p>
        </div>

        {/* Lista */}
        <div>
          <p className="mb-3 text-sm text-ink/60">
            {list.length} njësi në Objektin {building}
          </p>
          <ul className="max-h-[640px] space-y-2 overflow-y-auto pr-1">
            {list.map((u) => (
              <li key={u.id}>
                <button
                  onClick={() => setSelectedId(u.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl bg-white p-4 text-left ring-1 ring-sand-200 transition hover:ring-forest-600"
                >
                  <div>
                    <p className="font-medium text-forest-900">
                      {u.kind === "lokal" ? `Lokali ${u.code}` : `Banesa ${u.code}`}
                      <span className="ml-2 text-sm font-normal text-ink/50">{floorLabel(u.floor)}</span>
                    </p>
                    <p className="mt-0.5 text-sm text-ink/60">
                      {u.kind === "lokal" ? "Lokal afarist" : u.type} · {formatArea(u.area)}
                    </p>
                  </div>
                  <StatusBadge status={u.status} />
                </button>
              </li>
            ))}
            {list.length === 0 && (
              <li className="rounded-xl bg-white p-6 text-center text-sm text-ink/60 ring-1 ring-sand-200">
                Asnjë njësi nuk përputhet me filtrat.
              </li>
            )}
          </ul>
        </div>
      </div>

      <UnitDrawer unit={selected} onClose={() => setSelectedId(null)} />
    </div>
  );
}
