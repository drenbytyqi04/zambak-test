"use client";

import { useUnits } from "@/lib/store";

export function LiveStats() {
  const units = useUnits();
  const apts = units.filter((u) => u.kind === "banese");
  const shops = units.filter((u) => u.kind === "lokal");
  const stats = [
    { value: "4", label: "Objekte" },
    { value: String(apts.length), label: "Banesa" },
    { value: String(shops.length), label: "Lokale afariste" },
    { value: String(apts.filter((u) => u.status === "lire").length), label: "Banesa të lira tani" },
  ];
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/10 md:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="bg-forest-900/80 px-5 py-6 backdrop-blur">
          <dt className="text-xs uppercase tracking-widest text-sand-300">{s.label}</dt>
          <dd className="mt-2 font-serif text-4xl text-sand-50">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}
