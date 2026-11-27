"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { site } from "@/config/site";

const LINKS = [
  { href: "/#projekti", label: "Projekti" },
  { href: "/#lokacioni", label: "Lokacioni" },
  { href: "/#faciliteti", label: "Faciliteti" },
  { href: "/banesat", label: "Banesat" },
  { href: "/#planimetrite", label: "Planimetritë" },
  { href: "/#kontakti", label: "Kontakti" },
];

export function Navbar({ overlay = false }: { overlay?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const solid = !overlay || scrolled || open;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        solid ? "bg-forest-900/95 shadow-lg shadow-black/10 backdrop-blur" : "bg-transparent"
      }`}
    >
      <nav className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6">
        <Link href="/" className="flex items-baseline gap-2 text-sand-50" onClick={() => setOpen(false)}>
          <span className="font-serif text-2xl tracking-tight">{site.name.split(" ")[0]}</span>
          <span className="text-xs uppercase tracking-[0.3em] text-sand-300">
            {site.name.split(" ").slice(1).join(" ")}
          </span>
        </Link>

        <ul className="hidden items-center gap-7 whitespace-nowrap lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="text-sm text-sand-100/90 transition hover:text-white">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <Link
          href="/banesat"
          className="hidden rounded-full bg-sand-500 px-5 py-2.5 text-sm font-medium text-forest-950 transition hover:bg-sand-300 lg:inline-block"
        >
          Zgjidh banesën
        </Link>

        <button
          className="rounded-md p-2 text-sand-50 lg:hidden"
          aria-label={open ? "Mbyll menynë" : "Hap menynë"}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/10 px-4 lg:hidden"
          >
            {[...LINKS, { href: "/banesat", label: "Zgjidh banesën →" }].map((l, i) => (
              <li key={l.href + i}>
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="block py-3.5 text-base text-sand-50"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </header>
  );
}
