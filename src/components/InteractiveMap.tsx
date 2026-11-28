"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Layers } from "lucide-react";
import { site } from "@/config/site";
import { BUILDINGS, STATUS_LABEL, floorLabel, formatArea, planImage, type Unit } from "@/data/apartments";
import { AERIAL_POLYGONS, AERIAL_SIZE, PLAN_SIZE, UNIT_POLYGONS } from "@/data/geometry";
import { useUnits } from "@/lib/store";
import { StatusBadge, STATUS_STYLE } from "./StatusBadge";

const FILL = {
  lire: "rgba(16,185,129,0.42)",
  rezervuar: "rgba(245,158,11,0.5)",
  shitur: "rgba(225,29,72,0.42)",
} as const;
const STROKE = { lire: "#10b981", rezervuar: "#f59e0b", shitur: "#e11d48" } as const;

type Tip = { x: number; y: number; title: string; lines: string[] } | null;

export function InteractiveMap() {
  const units = useUnits();
  const router = useRouter();
  const params = useSearchParams();
  const building = Number(params.get("objekti")) || null;
  const floorParam = params.get("kati");
  const floor = floorParam === null ? null : Number(floorParam);
  const stepRef = useRef<HTMLDivElement>(null);

  const go = (b: number | null, f: number | null) => {
    const q = new URLSearchParams();
    if (b) q.set("objekti", String(b));
    if (b && f !== null) q.set("kati", String(f));
    router.replace(`/banesat${q.size ? `?${q}` : ""}`, { scroll: false });
    requestAnimationFrame(() => stepRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <div>
      <Steps building={building} floor={floor} onReset={() => go(null, null)} onBuilding={() => go(building, null)} />
      <div ref={stepRef} className="scroll-mt-24">
        <AnimatePresence mode="wait">
          {building === null ? (
            <Fade key="aerial">
              <Aerial units={units} onPick={(b) => go(b, null)} />
            </Fade>
          ) : floor === null ? (
            <Fade key={`b${building}`}>
              <Floors units={units} building={building} onPick={(f) => go(building, f)} onBack={() => go(null, null)} />
            </Fade>
          ) : (
            <Fade key={`b${building}f${floor}`}>
              <FloorPlan
                units={units}
                building={building}
                floor={floor}
                onFloor={(f) => go(building, f)}
                onBack={() => go(building, null)}
              />
            </Fade>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Fade({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
      {children}
    </motion.div>
  );
}

function Steps({ building, floor, onReset, onBuilding }: { building: number | null; floor: number | null; onReset: () => void; onBuilding: () => void }) {
  const item = (label: string, active: boolean, onClick?: () => void) => (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={`rounded-full px-3 py-1 text-sm transition ${active ? "bg-forest-800 text-sand-50" : "text-ink/60 hover:text-ink disabled:hover:text-ink/60"}`}
    >
      {label}
    </button>
  );
  return (
    <nav aria-label="Hapat" className="mb-4 flex flex-wrap items-center gap-1 text-ink/40">
      {item("1. Objekti", building === null, building !== null ? onReset : undefined)}
      <span>›</span>
      {item(building ? `2. Objekti ${building}` : "2. Kati", building !== null && floor === null, floor !== null ? onBuilding : undefined)}
      <span>›</span>
      {item(floor !== null ? `3. ${floorLabel(floor)}` : "3. Banesa", floor !== null)}
    </nav>
  );
}

/* ---------- Hapi 1: renderimi me objektet ---------- */
function Aerial({ units, onPick }: { units: Unit[]; onPick: (b: number) => void }) {
  const [tip, setTip] = useState<Tip>(null);
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);

  return (
    <div>
      <div ref={box} className="relative overflow-hidden rounded-3xl bg-forest-900" onMouseLeave={() => { setTip(null); setHover(null); }}>
        <Image src={site.heroImage} alt={`Kompleksi ${site.name}: zgjidhni objektin`} width={AERIAL_SIZE.w} height={AERIAL_SIZE.h} sizes="(max-width: 1280px) 100vw, 1216px" className="h-auto w-full" priority />
        <svg viewBox={`0 0 ${AERIAL_SIZE.w} ${AERIAL_SIZE.h}`} className="absolute inset-0 h-full w-full">
          {BUILDINGS.map((b) => {
            const bu = units.filter((u) => u.building === b && u.kind === "banese");
            const free = bu.filter((u) => u.status === "lire").length;
            const status = free > 0 ? "lire" : "shitur";
            const on = hover === b;
            return (
              <polygon
                key={b}
                points={AERIAL_POLYGONS[b]}
                role="button"
                tabIndex={0}
                aria-label={`Objekti ${b}: ${free} banesa të lira`}
                onClick={() => onPick(b)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onPick(b)}
                onMouseMove={(e) => {
                  const r = box.current!.getBoundingClientRect();
                  setHover(b);
                  setTip({ x: e.clientX - r.left, y: e.clientY - r.top, title: `Objekti ${b}`, lines: [`${free} banesa të lira nga ${bu.length}`, "Kliko për të zgjedhur katin"] });
                }}
                className="cursor-pointer outline-none transition-all duration-300 focus-visible:stroke-white"
                fill={FILL[status]}
                fillOpacity={on ? 1 : 0.55}
                stroke={on ? "#fff" : STROKE[status]}
                strokeWidth={on ? 3 : 2}
              />
            );
          })}
        </svg>
        <Tooltip tip={tip} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {BUILDINGS.map((b) => {
          const bu = units.filter((u) => u.building === b && u.kind === "banese");
          return (
            <button key={b} onClick={() => onPick(b)} onMouseEnter={() => setHover(b)} onMouseLeave={() => setHover(null)}
              className="rounded-2xl bg-white p-4 text-left ring-1 ring-sand-200 transition hover:ring-forest-600">
              <p className="font-serif text-xl text-forest-900">Objekti {b}</p>
              <p className="mt-1 text-sm text-ink/60">{bu.filter((u) => u.status === "lire").length} të lira nga {bu.length}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Hapi 2: katet ---------- */
function Floors({ units, building, onPick, onBack }: { units: Unit[]; building: number; onPick: (f: number) => void; onBack: () => void }) {
  const floors = Array.from({ length: site.residentialFloors + 1 }, (_, i) => site.residentialFloors - i);
  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <div className="relative self-start overflow-hidden rounded-3xl bg-forest-900">
        <Image src={site.heroImage} alt={`Objekti ${building}`} width={AERIAL_SIZE.w} height={AERIAL_SIZE.h} className="h-auto w-full opacity-90" sizes="(max-width: 1024px) 100vw, 640px" />
        <svg viewBox={`0 0 ${AERIAL_SIZE.w} ${AERIAL_SIZE.h}`} className="absolute inset-0 h-full w-full">
          <defs>
            <mask id="focus">
              <rect width="100%" height="100%" fill="white" />
              <polygon points={AERIAL_POLYGONS[building]} fill="black" />
            </mask>
          </defs>
          <rect width="100%" height="100%" fill="rgba(14,25,18,0.6)" mask="url(#focus)" />
          <polygon points={AERIAL_POLYGONS[building]} fill="none" stroke="#d4c4a5" strokeWidth={3} />
        </svg>
        <button onClick={onBack} className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-forest-950/70 px-4 py-2 text-sm text-sand-50 backdrop-blur hover:bg-forest-950">
          <ArrowLeft size={16} /> Të gjitha objektet
        </button>
      </div>
      <div>
        <h3 className="font-serif text-3xl text-forest-900">Objekti {building}</h3>
        <p className="mt-1 text-ink/60">Zgjidhni katin.</p>
        <ul className="mt-5 space-y-2">
          {floors.map((f) => {
            const fu = units.filter((u) => u.building === building && u.floor === f);
            const free = fu.filter((u) => u.status === "lire").length;
            return (
              <li key={f}>
                <button onClick={() => onPick(f)} className="group flex w-full items-center gap-4 rounded-xl bg-white px-4 py-3 text-left ring-1 ring-sand-200 transition hover:ring-forest-600">
                  <span className="w-24 font-medium text-forest-900">{floorLabel(f)}</span>
                  <span className="flex h-2 flex-1 overflow-hidden rounded-full bg-sand-100">
                    {(["lire", "rezervuar", "shitur"] as const).map((s) => (
                      <span key={s} className={STATUS_STYLE[s].dot} style={{ width: `${(fu.filter((u) => u.status === s).length / fu.length) * 100}%` }} />
                    ))}
                  </span>
                  <span className="w-28 text-right text-sm text-ink/60">
                    {free} {f === 0 ? "lokale" : "banesa"} të lira
                  </span>
                  <ArrowRight size={16} className="text-ink/30 transition group-hover:translate-x-0.5 group-hover:text-forest-700" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/* ---------- Hapi 3: planimetria interaktive ---------- */
function FloorPlan({ units, building, floor, onFloor, onBack }: { units: Unit[]; building: number; floor: number; onFloor: (f: number) => void; onBack: () => void }) {
  const router = useRouter();
  const [tip, setTip] = useState<Tip>(null);
  const box = useRef<HTMLDivElement>(null);
  const fu = useMemo(() => units.filter((u) => u.building === building && u.floor === floor), [units, building, floor]);
  const polys = floor > 0 ? UNIT_POLYGONS[building] : null;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-ink/70 ring-1 ring-sand-200 hover:bg-sand-100">
            <ArrowLeft size={15} /> Katet
          </button>
          <h3 className="font-serif text-2xl text-forest-900">Objekti {building} · {floorLabel(floor)}</h3>
        </div>
        <div className="flex items-center gap-2">
          <Layers size={16} className="text-ink/40" />
          <select value={floor} onChange={(e) => onFloor(Number(e.target.value))} className="rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-sand-200 focus:outline-none focus:ring-2 focus:ring-forest-600">
            {Array.from({ length: site.residentialFloors + 1 }, (_, i) => site.residentialFloors - i).map((f) => (
              <option key={f} value={f}>{floorLabel(f)}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div ref={box} className="relative self-start overflow-hidden rounded-3xl bg-white ring-1 ring-sand-200" onMouseLeave={() => setTip(null)}>
          {!polys && (
            <Image src={planImage({ building, floor })} alt={`Planimetria: Objekti ${building}, ${floorLabel(floor)}`} width={PLAN_SIZE.w} height={1839} className="h-auto w-full" sizes="(max-width: 1024px) 100vw, 760px" />
          )}
          {polys && (
            <svg viewBox={planViewBox(polys)} className="block h-auto w-full" role="img" aria-label={`Planimetria: Objekti ${building}, ${floorLabel(floor)}`}>
              <image href={planImage({ building, floor })} width={PLAN_SIZE.w} height={PLAN_SIZE.h} />
              {fu.map((u) => (
                <polygon
                  key={u.id}
                  points={polys[u.code]}
                  role="link"
                  tabIndex={0}
                  aria-label={`Banesa ${u.code}, ${u.type}, ${formatArea(u.area)}, ${STATUS_LABEL[u.status]}`}
                  onClick={() => router.push(`/banesat/${u.id}`)}
                  onKeyDown={(e) => e.key === "Enter" && router.push(`/banesat/${u.id}`)}
                  onMouseMove={(e) => {
                    const r = box.current!.getBoundingClientRect();
                    setTip({ x: e.clientX - r.left, y: e.clientY - r.top, title: u.code, lines: [`Struktura: ${u.type}`, `${floorLabel(u.floor)}`, formatArea(u.area), STATUS_LABEL[u.status]] });
                  }}
                  className="cursor-pointer outline-none transition-[fill-opacity] duration-200 hover:fill-opacity-90 focus-visible:stroke-forest-900"
                  fill={FILL[u.status]}
                  fillOpacity={0.75}
                  stroke={STROKE[u.status]}
                  strokeWidth={6}
                />
              ))}
            </svg>
          )}
          <Tooltip tip={tip} />
        </div>

        <ul className="space-y-2">
          {fu.map((u) => (
            <li key={u.id}>
              <Link href={`/banesat/${u.id}`} className="flex items-center justify-between gap-3 rounded-xl bg-white p-4 ring-1 ring-sand-200 transition hover:ring-forest-600">
                <div>
                  <p className="font-medium text-forest-900">{u.kind === "lokal" ? `Lokali ${u.code}` : `Banesa ${u.code}`}</p>
                  <p className="text-sm text-ink/60">{u.kind === "lokal" ? "Lokal afarist" : u.type} · {formatArea(u.area)}</p>
                </div>
                <StatusBadge status={u.status} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
      {floor === 0 && <p className="mt-3 text-sm text-ink/60">Lokalet afariste: zgjidhni lokalin nga lista për detaje.</p>}
    </div>
  );
}

// Pret planimetrinë rreth banesave (pa kornizën dhe tabelën e fletës).
function planViewBox(polys: Record<string, string>, pad = 70) {
  const pts = Object.values(polys).flatMap((s) => s.split(" ").map((p) => p.split(",").map(Number)));
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.max(Math.min(...xs) - pad, 0);
  const y = Math.max(Math.min(...ys) - pad, 0);
  return `${x} ${y} ${Math.max(...xs) + pad - x} ${Math.max(...ys) + pad - y}`;
}

function Tooltip({ tip }: { tip: Tip }) {
  if (!tip) return null;
  return (
    <div
      className="pointer-events-none absolute z-10 min-w-40 -translate-x-1/2 -translate-y-[calc(100%+14px)] rounded-xl bg-forest-950/95 px-4 py-3 text-sand-50 shadow-xl"
      style={{ left: tip.x, top: tip.y }}
    >
      <p className="font-serif text-lg">{tip.title}</p>
      {tip.lines.map((l) => (
        <p key={l} className="text-xs text-sand-200/80">{l}</p>
      ))}
    </div>
  );
}
