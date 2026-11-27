import Link from "next/link";
import { site } from "@/config/site";

export function Footer() {
  return (
    <footer className="bg-forest-950 text-sand-200">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-serif text-2xl text-sand-50">{site.name}</p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-sand-200/70">{site.tagline}.</p>
          <p className="mt-4 text-xs text-sand-200/50">Investitor: {site.investor}</p>
        </div>
        <div className="text-sm">
          <p className="mb-3 text-xs uppercase tracking-widest text-sand-300">Kontakti</p>
          <p><a href={`tel:${site.contact.phone.replace(/\s/g, "")}`} className="hover:text-white">{site.contact.phone}</a></p>
          <p className="mt-1"><a href={`mailto:${site.contact.email}`} className="hover:text-white">{site.contact.email}</a></p>
          <p className="mt-1">{site.contact.address}</p>
        </div>
        <div className="text-sm">
          <p className="mb-3 text-xs uppercase tracking-widest text-sand-300">Faqet</p>
          <ul className="space-y-1">
            <li><Link href="/banesat" className="hover:text-white">Banesat dhe lokalet</Link></li>
            <li><Link href="/#lokacioni" className="hover:text-white">Lokacioni</Link></li>
            <li><Link href="/#kontakti" className="hover:text-white">Kontakti</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-sand-200/50">
        © 2026 {site.name}. Të gjitha të drejtat e rezervuara.
      </div>
    </footer>
  );
}
