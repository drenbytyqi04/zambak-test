"use client";

// Shtresa e të dhënave për statusin e banesave.
// VERSIONI TEST: ndryshimet e adminit ruhen në localStorage (vetëm në këtë shfletues).
// Me Supabase: `useUnits` lexon nga tabela `units` (realtime) dhe `updateUnit` bën update,
// pa ndryshuar komponentët që i përdorin.

import { useMemo, useSyncExternalStore } from "react";
import { BASE_UNITS, type Unit } from "@/data/apartments";

type Patch = Partial<Pick<Unit, "status" | "price" | "note">>;
type Overrides = Record<string, Patch>;

const KEY = "zambak-demo-units-v1";
const EMPTY: Overrides = {};
const listeners = new Set<() => void>();
let cache: Overrides | null = null;

function read(): Overrides {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) || "{}") as Overrides;
  } catch {
    cache = {};
  }
  return cache;
}

function write(next: Overrides) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage i bllokuar: ndryshimi mbetet vetëm në memorie */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useUnits(): Unit[] {
  const o = useSyncExternalStore(subscribe, read, () => EMPTY);
  return useMemo(() => BASE_UNITS.map((u) => (o[u.id] ? { ...u, ...o[u.id] } : u)), [o]);
}

export function updateUnit(id: string, patch: Patch) {
  const cur = read();
  write({ ...cur, [id]: { ...cur[id], ...patch } });
}

export function resetDemo() {
  write({});
}
