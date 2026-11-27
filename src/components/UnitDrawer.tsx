"use client";

import Image from "next/image";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MessageCircle, Phone, X, ZoomIn } from "lucide-react";
import { site, whatsappLink } from "@/config/site";
import { floorLabel, formatArea, formatPrice, planImage, unitTitle, type Unit } from "@/data/apartments";
import { StatusBadge } from "./StatusBadge";

export function UnitDrawer({ unit, onClose }: { unit: Unit | null; onClose: () => void }) {
  useEffect(() => {
    if (!unit) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [unit, onClose]);

  return (
    <AnimatePresence>
      {unit && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-forest-950/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={unitTitle(unit)}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col overflow-y-auto bg-sand-50 shadow-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 300 }}
          >
            <div className="flex items-start justify-between gap-4 border-b border-sand-200 p-6">
              <div>
                <p className="text-xs uppercase tracking-widest text-sand-600">
                  Objekti {unit.building} · {floorLabel(unit.floor)}
                </p>
                <h2 className="mt-1 font-serif text-3xl text-forest-900">
                  {unit.kind === "lokal" ? `Lokali ${unit.code}` : `Banesa ${unit.code}`}
                </h2>
                <div className="mt-3"><StatusBadge status={unit.status} /></div>
              </div>
              <button onClick={onClose} aria-label="Mbyll" className="rounded-full p-2 hover:bg-sand-200">
                <X size={22} />
              </button>
            </div>

            <dl className="grid grid-cols-3 gap-px bg-sand-200">
              {[
                ["Tipi", unit.kind === "lokal" ? "Lokal afarist" : unit.type],
                ["Sipërfaqja", formatArea(unit.area)],
                ["Çmimi", unit.status === "shitur" ? "-" : formatPrice(unit.price)],
              ].map(([k, v]) => (
                <div key={k} className="bg-sand-50 p-4">
                  <dt className="text-xs text-ink/50">{k}</dt>
                  <dd className="mt-1 font-medium text-forest-900">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="p-6">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-medium text-forest-900">
                  {unit.kind === "lokal" ? "Planimetria e përdhesës" : "Planimetria e katit karakteristik"}
                </p>
                <a
                  href={planImage(unit)}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs text-sand-600 hover:underline"
                >
                  <ZoomIn size={14} /> Hape të plotë
                </a>
              </div>
              <a href={planImage(unit)} target="_blank" className="block overflow-hidden rounded-xl border border-sand-200 bg-white">
                <Image
                  src={planImage(unit)}
                  alt={`Planimetria: Objekti ${unit.building}, ${floorLabel(unit.floor)}`}
                  width={2600}
                  height={1700}
                  className="h-auto w-full"
                  sizes="(max-width: 640px) 100vw, 576px"
                />
              </a>
              <p className="mt-2 text-xs text-ink/50">
                {unit.kind === "lokal"
                  ? `Gjeni lokalin ${unit.code} në planimetri.`
                  : `Gjeni banesën ${unit.code} në planimetri (të njëjtat banesa përsëriten në çdo kat).`}
              </p>
            </div>

            <div className="mt-auto grid gap-3 border-t border-sand-200 p-6 sm:grid-cols-2">
              <a
                href={whatsappLink(`Përshëndetje, jam i interesuar për ${unitTitle(unit)} (${formatArea(unit.area)}) në ${site.name}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-forest-800 px-5 py-3 text-sm font-medium text-sand-50 transition hover:bg-forest-700"
              >
                <MessageCircle size={18} /> Pyet në WhatsApp
              </a>
              <a
                href={`tel:${site.contact.phone.replace(/\s/g, "")}`}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-forest-800 px-5 py-3 text-sm font-medium text-forest-900 transition hover:bg-forest-800 hover:text-sand-50"
              >
                <Phone size={18} /> Na telefononi
              </a>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
