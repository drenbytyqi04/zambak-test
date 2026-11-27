"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { ExternalLink, LogOut, RotateCcw, Search } from "lucide-react";
import { site } from "@/config/site";
import {
  BUILDINGS,
  STATUS_LABEL,
  floorLabel,
  formatArea,
  type Status,
} from "@/data/apartments";
import { resetDemo, updateUnit, useUnits } from "@/lib/store";
import { STATUS_STYLE } from "@/components/StatusBadge";

const SESSION_KEY = "zambak-admin-session";
const STATUSES: Status[] = ["lire", "rezervuar", "shitur"];

function Login({ onOk }: { onOk: () => void }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState(false);
  return (
    <main className="grid min-h-screen place-items-center bg-forest-900 px-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (pw === site.adminDemoPassword) onOk();
          else setErr(true);
        }}
        className="w-full max-w-sm rounded-3xl bg-sand-50 p-8 shadow-2xl"
      >
        <p className="font-serif text-3xl text-forest-900">{site.name}</p>
        <p className="mt-1 text-sm text-ink/60">Paneli i administrimit</p>
        <label className="mt-8 grid gap-1.5 text-sm">
          Fjalëkalimi
          <input
            type="password"
            autoFocus
            value={pw}
            onChange={(e) => {
              setPw(e.target.value);
              setErr(false);
            }}
            className="rounded-xl bg-white px-4 py-3 ring-1 ring-sand-200 focus:outline-none focus:ring-2 focus:ring-forest-600"
          />
        </label>
        {err && <p className="mt-2 text-sm text-rose-600">Fjalëkalim i gabuar.</p>}
        <button className="mt-6 w-full rounded-full bg-forest-800 py-3 font-medium text-sand-50 hover:bg-forest-700">
          Hyr
        </button>
        <p className="mt-6 text-xs leading-relaxed text-ink/50">
          Version test: hyrja është e thjeshtë dhe ndryshimet ruhen vetëm në këtë shfletues.
        </p>
      </form>
    </main>
  );
}

// Sesioni i thjeshtë i testit (sessionStorage). Me Supabase zëvendësohet nga Supabase Auth.
const sessionListeners = new Set<() => void>();
let memorySession = false;
const readSession = () => {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return memorySession;
  }
};
const writeSession = (on: boolean) => {
  memorySession = on;
  try {
    if (on) sessionStorage.setItem(SESSION_KEY, "1");
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {}
  sessionListeners.forEach((l) => l());
};
const subscribeSession = (l: () => void) => {
  sessionListeners.add(l);
  return () => {
    sessionListeners.delete(l);
  };
};

export function AdminPanel() {
  const authed = useSyncExternalStore(subscribeSession, readSession, () => null);
  if (authed === null) return null;
  if (!authed) return <Login onOk={() => writeSession(true)} />;
  return <Dashboard onLogout={() => writeSession(false)} />;
}

function Dashboard({ onLogout }: { onLogout: () => void }) {
  const units = useUnits();
  const [q, setQ] = useState("");
  const [building, setBuilding] = useState<number | "all">("all");
  const [kind, setKind] = useState<"all" | "banese" | "lokal">("all");
  const [status, setStatus] = useState<Status | "all">("all");
  const [flash, setFlash] = useState<string | null>(null);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return units.filter(
      (u) =>
        (building === "all" || u.building === building) &&
        (kind === "all" || u.kind === kind) &&
        (status === "all" || u.status === status) &&
        (!s || `${u.code} o${u.building} k${u.floor} ${u.type} ${u.note ?? ""}`.toLowerCase().includes(s)),
    );
  }, [units, q, building, kind, status]);

  const count = (st: Status) => units.filter((u) => u.status === st).length;
  const soldPct = Math.round((count("shitur") / units.length) * 100);

  const setUnitStatus = (id: string, st: Status) => {
    updateUnit(id, { status: st });
    setFlash(id);
    setTimeout(() => setFlash((f) => (f === id ? null : f)), 900);
  };

  const select = "rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-sand-200 focus:outline-none focus:ring-2 focus:ring-forest-600";

  return (
    <div className="min-h-screen bg-sand-50">
      <header className="sticky top-0 z-20 border-b border-sand-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <p className="font-serif text-xl text-forest-900">{site.name}</p>
            <p className="text-xs text-ink/50">Paneli i administrimit</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/banesat" target="_blank" className="hidden items-center gap-1.5 rounded-full px-4 py-2 text-sm text-forest-800 ring-1 ring-sand-200 hover:bg-sand-100 sm:inline-flex">
              <ExternalLink size={15} /> Shiko faqen
            </Link>
            <button onClick={onLogout} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm text-ink/70 ring-1 ring-sand-200 hover:bg-sand-100">
              <LogOut size={15} /> Dil
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          <strong>Version test.</strong> Ndryshimet ruhen vetëm në këtë shfletues. Hape <Link href="/banesat" target="_blank" className="underline">faqen e banesave</Link> në një tab tjetër
          dhe ndrysho një status këtu: harta përditësohet menjëherë. Me Supabase, ndryshimet do të duken për të gjithë vizitorët.
        </div>

        {/* Statistikat */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Stat label="Gjithsej njësi" value={units.length} />
          {STATUSES.map((s) => (
            <Stat key={s} label={STATUS_LABEL[s]} value={count(s)} dot={STATUS_STYLE[s].dot} />
          ))}
          <div className="col-span-2 rounded-2xl bg-forest-900 p-5 text-sand-50 lg:col-span-1">
            <p className="text-xs uppercase tracking-wider text-sand-300">Shitur</p>
            <p className="mt-1 font-serif text-3xl">{soldPct}%</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <motion.div className="h-full bg-sand-500" animate={{ width: `${soldPct}%` }} />
            </div>
          </div>
        </div>

        {/* Për objekt */}
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {BUILDINGS.map((b) => {
            const bu = units.filter((u) => u.building === b);
            return (
              <div key={b} className="rounded-2xl bg-white p-4 ring-1 ring-sand-200">
                <p className="text-sm font-medium text-forest-900">Objekti {b}</p>
                <div className="mt-2 flex h-2 overflow-hidden rounded-full">
                  {STATUSES.map((s) => (
                    <div key={s} className={STATUS_STYLE[s].dot} style={{ width: `${(bu.filter((u) => u.status === s).length / bu.length) * 100}%` }} />
                  ))}
                </div>
                <p className="mt-2 text-xs text-ink/60">
                  {bu.filter((u) => u.status === "lire").length} të lira · {bu.filter((u) => u.status === "shitur").length} të shitura
                </p>
              </div>
            );
          })}
        </div>

        {/* Filtrat */}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <label className="relative min-w-0 flex-1 basis-56">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Kërko: B5, L02, 1+3…"
              className="w-full rounded-lg bg-white py-2 pl-9 pr-3 text-sm ring-1 ring-sand-200 focus:outline-none focus:ring-2 focus:ring-forest-600"
            />
          </label>
          <select className={select} value={building} onChange={(e) => setBuilding(e.target.value === "all" ? "all" : Number(e.target.value))}>
            <option value="all">Të gjitha objektet</option>
            {BUILDINGS.map((b) => <option key={b} value={b}>Objekti {b}</option>)}
          </select>
          <select className={select} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="all">Banesa + lokale</option>
            <option value="banese">Vetëm banesa</option>
            <option value="lokal">Vetëm lokale</option>
          </select>
          <select className={select} value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="all">Çdo status</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
          <button
            onClick={() => confirm("Të kthehen të gjitha statuset në gjendjen fillestare të demos?") && resetDemo()}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-ink/60 hover:bg-sand-100"
          >
            <RotateCcw size={15} /> Reseto demon
          </button>
        </div>

        {/* Tabela */}
        <div className="mt-4 overflow-x-auto rounded-2xl bg-white ring-1 ring-sand-200">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-sand-200 bg-sand-100/60 text-xs uppercase tracking-wider text-ink/50">
              <tr>
                <th className="px-4 py-3 font-medium">Njësia</th>
                <th className="px-4 py-3 font-medium">Objekti</th>
                <th className="px-4 py-3 font-medium">Kati</th>
                <th className="px-4 py-3 font-medium">Tipi</th>
                <th className="px-4 py-3 font-medium">Sipërfaqja</th>
                <th className="px-4 py-3 font-medium">Çmimi (€)</th>
                <th className="px-4 py-3 font-medium">Statusi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr
                  key={u.id}
                  className={`border-b border-sand-100 transition-colors last:border-0 ${flash === u.id ? "bg-emerald-50" : "hover:bg-sand-50"}`}
                >
                  <td className="px-4 py-2.5 font-medium text-forest-900">{u.code}</td>
                  <td className="px-4 py-2.5">{u.building}</td>
                  <td className="px-4 py-2.5 text-ink/70">{floorLabel(u.floor)}</td>
                  <td className="px-4 py-2.5 text-ink/70">{u.kind === "lokal" ? "Lokal" : u.type}</td>
                  <td className="px-4 py-2.5 text-ink/70">{formatArea(u.area)}</td>
                  <td className="px-4 py-2.5">
                    <input
                      key={`${u.id}-${u.price}`}
                      type="number"
                      min={0}
                      step={500}
                      defaultValue={u.price ?? ""}
                      placeholder="Sipas kërkesës"
                      onBlur={(e) => {
                        const v = e.target.value === "" ? null : Number(e.target.value);
                        if (v !== u.price) updateUnit(u.id, { price: v });
                      }}
                      className="w-32 rounded-md bg-transparent px-2 py-1 ring-1 ring-transparent hover:ring-sand-200 focus:outline-none focus:ring-forest-600"
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="inline-flex rounded-lg bg-sand-100 p-0.5" role="radiogroup" aria-label={`Statusi i ${u.code}`}>
                      {STATUSES.map((s) => (
                        <button
                          key={s}
                          role="radio"
                          aria-checked={u.status === s}
                          onClick={() => setUnitStatus(u.id, s)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                            u.status === s ? `${STATUS_STYLE[s].dot} text-white shadow-sm` : "text-ink/60 hover:text-ink"
                          }`}
                        >
                          {STATUS_LABEL[s]}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-ink/50">Asnjë njësi nuk përputhet me filtrat.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-ink/50">{rows.length} njësi të shfaqura</p>
      </main>
    </div>
  );
}

function Stat({ label, value, dot }: { label: string; value: number; dot?: string }) {
  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-sand-200">
      <p className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-ink/50">
        {dot && <span className={`size-2 rounded-full ${dot}`} />} {label}
      </p>
      <p className="mt-1 font-serif text-3xl text-forest-900">{value}</p>
    </div>
  );
}
