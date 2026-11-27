import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { UnitExplorer } from "@/components/UnitExplorer";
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
            Zgjidhni objektin, filtroni sipas strukturës dhe sipërfaqes, dhe klikoni në një njësi për ta parë në planimetri.
          </p>
          <div className="mt-10">
            <UnitExplorer />
          </div>
        </section>
      </main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
