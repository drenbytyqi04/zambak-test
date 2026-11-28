import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Suspense } from "react";
import { UnitExplorer } from "@/components/UnitExplorer";
import { InteractiveMap } from "@/components/InteractiveMap";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Banesat dhe lokalet",
  description: `Zgjidhni banesën ose lokalin në ${site.name}: filtroni sipas objektit, strukturës, sipërfaqes dhe statusit.`,
};

export default function BanesatPage() {
  return (
    <>
      <Navbar />
      <main className="flex-1 pt-18">
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="text-sm uppercase tracking-[0.3em] text-sand-600">Banesat dhe lokalet</p>
          <h1 className="mt-3 font-serif text-4xl text-forest-900 sm:text-5xl">Gjeni shtëpinë tuaj</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink/70">
            Klikoni objektin në pamjen nga lart, zgjidhni katin dhe pastaj banesën në planimetri.
          </p>
          <div className="mt-10">
            <Suspense fallback={<div className="aspect-video rounded-3xl bg-sand-100" />}>
              <InteractiveMap />
            </Suspense>
          </div>
        </section>
        <section className="border-t border-sand-200 bg-sand-100/50">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
            <h2 className="font-serif text-3xl text-forest-900 sm:text-4xl">Të gjitha njësitë, me filtra</h2>
            <p className="mt-2 text-ink/70">Filtroni sipas strukturës, sipërfaqes dhe statusit.</p>
            <div className="mt-8">
              <UnitExplorer />
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
