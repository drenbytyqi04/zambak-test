"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { site, whatsappLink } from "@/config/site";

// Test: formulari hap WhatsApp me mesazhin e plotësuar.
// Me backend: dërgohet në Supabase/email dhe ruhet si "lead" në panel.
export function ContactForm() {
  const [form, setForm] = useState({ name: "", phone: "", interest: "Banesë 1+2", message: "" });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = `Përshëndetje ${site.name},\nEmri: ${form.name}\nTelefoni: ${form.phone}\nInteresimi: ${form.interest}\n${form.message}`;
    window.open(whatsappLink(text), "_blank", "noopener");
  };

  const field = "w-full rounded-xl border-0 bg-white px-4 py-3 text-ink ring-1 ring-inset ring-sand-200 placeholder:text-ink/40 focus:ring-2 focus:ring-forest-600 focus:outline-none";

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-1.5 text-sm">
        Emri dhe mbiemri
        <input required value={form.name} onChange={set("name")} className={field} autoComplete="name" />
      </label>
      <label className="grid gap-1.5 text-sm">
        Telefoni
        <input required type="tel" value={form.phone} onChange={set("phone")} className={field} autoComplete="tel" />
      </label>
      <label className="grid gap-1.5 text-sm sm:col-span-2">
        Jam i interesuar për
        <select value={form.interest} onChange={set("interest")} className={field}>
          <option>Banesë 1+1</option>
          <option>Banesë 1+2</option>
          <option>Banesë 1+3</option>
          <option>Lokal afarist</option>
        </select>
      </label>
      <label className="grid gap-1.5 text-sm sm:col-span-2">
        Mesazhi (opsional)
        <textarea rows={4} value={form.message} onChange={set("message")} className={field} />
      </label>
      <button
        type="submit"
        className="inline-flex items-center justify-center gap-2 rounded-full bg-forest-800 px-6 py-3.5 font-medium text-sand-50 transition hover:bg-forest-700 sm:col-span-2 sm:justify-self-start"
      >
        <Send size={18} /> Dërgo kërkesën
      </button>
    </form>
  );
}
