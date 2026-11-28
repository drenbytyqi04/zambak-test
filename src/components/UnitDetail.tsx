"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Box, Download, MessageCircle, Phone, Rotate3d, Square } from "lucide-react";
import { site, whatsappLink } from "@/config/site";
import { floorLabel, formatArea, formatPrice, planImage, unitPlanImage, unitTitle } from "@/data/apartments";
import { UNIT_MEDIA, mediaKey } from "@/data/media";
import { useUnits } from "@/lib/store";
import { StatusBadge } from "./StatusBadge";
import dynamic from "next/dynamic";

const Unit3D = dynamic(() => import("./Unit3D").then((m) => m.Unit3D), { ssr: false });

type Tab = "2d" | "3d" | "360";

export function UnitDetail({ id }: { id: string }) {
  const unit = useUnits().find((u) => u.id === id)!;
  const [tab, setTab] = useState<Tab>("2d");
  const isFlat = unit.kind === "banese";
  const media = UNIT_MEDIA[mediaKey(unit.building, unit.code)] ?? {};
  const plan2d = unitPlanImage(unit);
  const pdf = isFlat ? `/plans/units/O${unit.building}-${unit.code}.pdf` : planImage(unit);
  const back = `/banesat?objekti=${unit.building}&kati=${unit.floor}`;

  const rows: [string, React.ReactNode][] = [
    ["Njësia", unit.code],
    ["Objekti", unit.building],
    ["Kati", floorLabel(unit.floor)],
    ["Tipi", isFlat ? unit.type : "Lokal afarist"],
    ["Sipërfaqja (bruto)", formatArea(unit.area)],
    ["Çmimi", unit.status === "shitur" ? "-" : formatPrice(unit.price)],
  ];

  return (
    <div className="grid min-h-[calc(100svh-4.5rem)] lg:grid-cols-[minmax(360px,440px)_1fr]">
      {/* Paneli majtas */}
      <aside className="flex flex-col bg-forest-900 p-6 text-sand-50 sm:p-8">
        <Link href={back} className="inline-flex items-center gap-1.5 self-start text-sm text-sand-200/80 hover:text-white">
          <ArrowLeft size={16} /> Objekti {unit.building} · {floorLabel(unit.floor)}
        </Link>
        <p className="mt-8 text-xs uppercase tracking-[0.3em] text-sand-300">{isFlat ? "Apartamenti" : "Lokali afarist"}</p>
        <h1 className="mt-2 font-serif text-4xl">{unitTitle(unit).split(" · ")[0]}</h1>
        <div className="mt-3"><StatusBadge status={unit.status} /></div>

        <div className="mt-8 rounded-2xl bg-sand-50 p-5 text-ink lg:mt-auto">
          <dl className="divide-y divide-sand-200">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between py-3 text-sm">
                <dt className="text-ink/55">{k}</dt>
                <dd className="font-medium text-forest-900">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={`tel:${site.contact.phone.replace(/\s/g, "")}`} aria-label="Telefono" className="grid size-11 place-items-center rounded-full ring-1 ring-forest-800 text-forest-900 hover:bg-forest-800 hover:text-sand-50">
              <Phone size={18} />
            </a>
            <a
              href={whatsappLink(`Përshëndetje, jam i interesuar për ${unitTitle(unit)} (${formatArea(unit.area)}) në ${site.name}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-forest-800 px-5 py-2.5 text-sm font-medium text-sand-50 hover:bg-forest-700"
            >
              <MessageCircle size={17} /> Na kontaktoni
            </a>
            <a href={pdf} download className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-forest-900 ring-1 ring-forest-800 hover:bg-sand-100">
              <Download size={17} /> {isFlat ? "Shkarko PDF" : "Planimetria"}
            </a>
          </div>
        </div>
      </aside>

      {/* Pamja djathtas */}
      <section className="flex flex-col bg-white">
        <div className="relative flex flex-1 items-center justify-center p-4 sm:p-10">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="w-full">
              {tab === "2d" && (
                <Image src={plan2d} alt={`Planimetria 2D: ${unitTitle(unit)}`} width={1800} height={1400} className="mx-auto h-auto max-h-[70vh] w-auto max-w-full object-contain" sizes="(max-width: 1024px) 100vw, 60vw" priority />
              )}
              {tab === "3d" &&
                (media.model3d ? (
                  <div className="mx-auto max-w-4xl">
                    <Unit3D
                      src={`/plans/3d/O${unit.building}-${unit.code}.json`}
                      floor={`/plans/3d/O${unit.building}-${unit.code}-floor.webp`}
                    />
                  </div>
                ) : media.plan3d ? (
                  <Image src={media.plan3d} alt={`Planimetria 3D: ${unitTitle(unit)}`} width={1800} height={1400} className="mx-auto h-auto max-h-[70vh] w-auto max-w-full object-contain" sizes="60vw" />
                ) : (
                  <Soon icon={<Box size={28} />} title="Planimetria 3D" text="Planimetria 3D me mobilim për këtë banesë do të shtohet së shpejti." />
                ))}
              {tab === "360" &&
                (media.tour360 ? (
                  <iframe src={media.tour360} title={`Turi virtual 360°: ${unitTitle(unit)}`} allow="xr-spatial-tracking; gyroscope; accelerometer; fullscreen" allowFullScreen className="aspect-video w-full rounded-2xl border-0" />
                ) : (
                  <Soon icon={<Rotate3d size={28} />} title="Turi virtual 360°" text="Turi virtual 360° do të shtohet së shpejti. Ndërkohë, na kontaktoni për një vizitë." />
                ))}
            </motion.div>
          </AnimatePresence>
        </div>
        {isFlat && (
          <div className="flex justify-center gap-2 border-t border-sand-100 p-5">
            {([
              ["3d", "3D", <Box key="i" size={15} />],
              ["2d", "2D", <Square key="i" size={15} />],
              ["360", "360 Virtual", <Rotate3d key="i" size={15} />],
            ] as const).map(([k, label, icon]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                aria-pressed={tab === k}
                className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-sm transition ${tab === k ? "bg-forest-900 text-sand-50" : "text-ink/70 ring-1 ring-sand-200 hover:ring-forest-600"}`}
              >
                {icon} {label}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Soon({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center rounded-3xl bg-sand-50 px-8 py-14 text-center ring-1 ring-sand-200">
      <span className="grid size-14 place-items-center rounded-2xl bg-sand-100 text-forest-700">{icon}</span>
      <p className="mt-5 font-serif text-2xl text-forest-900">{title}</p>
      <p className="mt-2 text-ink/60">{text}</p>
    </div>
  );
}
