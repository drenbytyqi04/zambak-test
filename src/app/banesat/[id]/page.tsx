import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BASE_UNITS, formatArea, unitTitle } from "@/data/apartments";
import { site } from "@/config/site";
import { Navbar } from "@/components/Navbar";
import { UnitDetail } from "@/components/UnitDetail";

export function generateStaticParams() {
  return BASE_UNITS.map((u) => ({ id: u.id }));
}

export async function generateMetadata({ params }: PageProps<"/banesat/[id]">): Promise<Metadata> {
  const { id } = await params;
  const u = BASE_UNITS.find((x) => x.id === id);
  if (!u) return {};
  return {
    title: unitTitle(u),
    description: `${unitTitle(u)} në ${site.name}, ${site.city}: ${u.kind === "lokal" ? "lokal afarist" : u.type}, ${formatArea(u.area)}.`,
  };
}

export default async function UnitPage({ params }: PageProps<"/banesat/[id]">) {
  const { id } = await params;
  const unit = BASE_UNITS.find((u) => u.id === id);
  if (!unit) notFound();
  return (
    <>
      <Navbar />
      <main className="flex-1 pt-18">
        <UnitDetail id={unit.id} />
      </main>
    </>
  );
}
