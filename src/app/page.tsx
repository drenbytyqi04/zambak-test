import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Car,
  MapPin,
  Phone,
  Store,
  Trees,
  ShieldCheck,
  Sun,
  Mail,
} from "lucide-react";
import { site } from "@/config/site";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Reveal } from "@/components/Reveal";
import { LiveStats } from "@/components/LiveStats";
import { ContactForm } from "@/components/ContactForm";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { BUILDINGS } from "@/data/apartments";

const AMENITIES = [
  { icon: Car, title: "Parking nëntokësor", text: "Vende parkimi në bodrum, me hyrje direkte për banorët." },
  { icon: Store, title: "Lokale në përdhesë", text: "Shërbime e dyqane poshtë shtëpisë, përgjatë rrugës kryesore." },
  { icon: Trees, title: "Hapësira të gjelbra", text: "Oborr i brendshëm dhe gjelbërim rreth objekteve." },
  { icon: Sun, title: "Dritë natyrale", text: "Banesa me loxha dhe orientim të menduar për diellin." },
  { icon: ShieldCheck, title: "Ndërtim cilësor", text: "Projekt nga arkitektë të licencuar dhe standarde moderne." },
  { icon: Building2, title: "Ashensor në çdo objekt", text: "Shkallë dhe ashensor në bërthamën qendrore të çdo lamele." },
];

export default function Home() {
  return (
    <>
      <Navbar overlay />
      <main className="flex-1">
        {/* HERO */}
        <section className="relative isolate flex min-h-[100svh] items-end overflow-hidden bg-forest-950">
          <Image
            src={site.heroImage}
            alt={`Pamje nga lart e kompleksit ${site.name} në ${site.city}`}
            fill
            priority
            sizes="100vw"
            className="-z-10 object-cover object-[65%_center]"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950 via-forest-950/55 to-forest-950/25" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-950/70 via-forest-950/25 to-transparent" />
          <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-32 sm:px-6 sm:pb-14">
            <Reveal>
              <p className="text-sm uppercase tracking-[0.35em] text-sand-300">{site.city} · {site.investor}</p>
              <h1 className="mt-4 max-w-4xl font-serif text-5xl leading-[1.05] text-sand-50 sm:text-7xl">
                {site.name}
              </h1>
              <p className="mt-5 max-w-xl text-lg text-sand-100/85">{site.tagline}. Katër objekte, banesa 1+1 deri 1+3 dhe lokale afariste.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/banesat"
                  className="inline-flex items-center gap-2 rounded-full bg-sand-500 px-6 py-3.5 font-medium text-forest-950 transition hover:bg-sand-300"
                >
                  Shiko banesat e lira <ArrowRight size={18} />
                </Link>
                <a
                  href="#kontakti"
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-medium text-sand-50 ring-1 ring-sand-50/40 transition hover:bg-white/10"
                >
                  Na kontaktoni
                </a>
              </div>
            </Reveal>
            <Reveal delay={0.2} className="mt-12">
              <LiveStats />
            </Reveal>
          </div>
        </section>

        {/* PROJEKTI */}
        <section id="projekti" className="scroll-mt-20 py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
            <Reveal>
              <p className="text-sm uppercase tracking-[0.3em] text-sand-600">Projekti</p>
              <h2 className="mt-3 font-serif text-4xl leading-tight text-forest-900 sm:text-5xl">
                Shtëpi e re, mes qytetit dhe natyrës
              </h2>
              <p className="mt-6 text-lg leading-relaxed text-ink/70">{site.description}</p>
              <p className="mt-4 leading-relaxed text-ink/70">
                Çdo objekt ka 7–8 banesa për kat, rreth një bërthame qendrore me shkallë dhe ashensor.
                Planimetritë janë funksionale, me loxha, depo dhe dhoma të ndriçuara natyrshëm.
              </p>
              <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-sand-200 pt-6">
                {[
                  ["1+1", "55–72 m²"],
                  ["1+2", "79–113 m²"],
                  ["1+3", "109–133 m²"],
                ].map(([t, a]) => (
                  <div key={t}>
                    <dt className="font-serif text-3xl text-forest-800">{t}</dt>
                    <dd className="mt-1 text-sm text-ink/60">{a}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
            <Reveal delay={0.15}>
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-forest-900 shadow-2xl shadow-forest-950/20">
                <Image src={site.heroImage} alt={`Objektet e ${site.name}`} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
              </div>
            </Reveal>
          </div>
        </section>

        {/* LOKACIONI */}
        <section id="lokacioni" className="scroll-mt-20 bg-forest-900 py-20 text-sand-50 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal className="max-w-2xl">
              <p className="text-sm uppercase tracking-[0.3em] text-sand-300">Lokacioni</p>
              <h2 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">Gjithçka që ju duhet, afër</h2>
              <p className="mt-5 text-lg text-sand-100/75">
                Kompleksi shtrihet përgjatë një rruge kryesore në {site.city}, me pyllin në anën tjetër:
                qetësi për familjen dhe qasje e shpejtë në qytet.
              </p>
            </Reveal>
            <div className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {site.distances.map((d, i) => (
                <Reveal key={d.label} delay={i * 0.08}>
                  <div className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                    <p className="font-serif text-4xl text-sand-300">{d.value}</p>
                    <p className="mt-2 text-sm text-sand-100/80">{d.label}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal className="mt-8">
              <a
                href={site.contact.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sand-300 hover:text-sand-50"
              >
                <MapPin size={18} /> Hape në Google Maps
              </a>
            </Reveal>
          </div>
        </section>

        {/* FACILITETI */}
        <section id="faciliteti" className="scroll-mt-20 py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal className="max-w-2xl">
              <p className="text-sm uppercase tracking-[0.3em] text-sand-600">Faciliteti</p>
              <h2 className="mt-3 font-serif text-4xl leading-tight text-forest-900 sm:text-5xl">Të menduara për jetën e përditshme</h2>
            </Reveal>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {AMENITIES.map((a, i) => (
                <Reveal key={a.title} delay={(i % 3) * 0.08}>
                  <div className="h-full rounded-2xl bg-white p-7 ring-1 ring-sand-200">
                    <span className="grid size-12 place-items-center rounded-xl bg-sand-100 text-forest-700">
                      <a.icon size={24} />
                    </span>
                    <h3 className="mt-5 text-lg font-semibold text-forest-900">{a.title}</h3>
                    <p className="mt-2 leading-relaxed text-ink/65">{a.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* PLANIMETRITË */}
        <section id="planimetrite" className="scroll-mt-20 bg-sand-100 py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-sm uppercase tracking-[0.3em] text-sand-600">Planimetritë</p>
                <h2 className="mt-3 font-serif text-4xl leading-tight text-forest-900 sm:text-5xl">Katër objekte, një kompleks</h2>
              </div>
              <Link href="/banesat" className="inline-flex items-center gap-2 font-medium text-forest-800 hover:underline">
                Zgjidh banesën në hartë <ArrowRight size={18} />
              </Link>
            </Reveal>
            <div className="mt-12 grid gap-5 sm:grid-cols-2">
              {BUILDINGS.map((b, i) => (
                <Reveal key={b} delay={(i % 2) * 0.1}>
                  <a
                    href={`/plans/objekti-${b}-kati.webp`}
                    target="_blank"
                    className="group block overflow-hidden rounded-2xl bg-white ring-1 ring-sand-200 transition hover:ring-forest-600"
                  >
                    <div className="relative aspect-[3/2] overflow-hidden">
                      <Image
                        src={`/plans/objekti-${b}-kati.webp`}
                        alt={`Planimetria e katit karakteristik: Objekti ${b}`}
                        fill
                        sizes="(max-width: 640px) 100vw, 50vw"
                        className="object-cover transition duration-700 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex items-center justify-between p-5">
                      <p className="font-serif text-xl text-forest-900">Objekti {b}</p>
                      <p className="text-sm text-ink/60">Kati karakteristik</p>
                    </div>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* KONTAKTI */}
        <section id="kontakti" className="scroll-mt-20 py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.3fr]">
            <Reveal>
              <p className="text-sm uppercase tracking-[0.3em] text-sand-600">Kontakti</p>
              <h2 className="mt-3 font-serif text-4xl leading-tight text-forest-900 sm:text-5xl">Rezervoni një takim</h2>
              <p className="mt-5 text-lg text-ink/70">
                Na lini numrin tuaj dhe ju kontaktojmë për çmimet, planimetritë dhe vizitën në terren.
              </p>
              <ul className="mt-8 space-y-4">
                <li><a href={`tel:${site.contact.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-3 text-forest-900 hover:underline"><Phone size={20} className="text-sand-600" /> {site.contact.phone}</a></li>
                <li><a href={`mailto:${site.contact.email}`} className="inline-flex items-center gap-3 text-forest-900 hover:underline"><Mail size={20} className="text-sand-600" /> {site.contact.email}</a></li>
                <li className="inline-flex items-center gap-3 text-forest-900"><MapPin size={20} className="text-sand-600" /> {site.contact.address}</li>
              </ul>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="rounded-3xl bg-sand-100 p-6 sm:p-8">
                <ContactForm />
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
