import { MessageCircle } from "lucide-react";
import { site, whatsappLink } from "@/config/site";

export function WhatsAppButton() {
  return (
    <a
      href={whatsappLink(`Përshëndetje, jam i interesuar për ${site.name}.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Na shkruani në WhatsApp"
      className="fixed bottom-5 right-5 z-40 grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-xl shadow-black/20 transition hover:scale-105"
    >
      <MessageCircle size={26} />
    </a>
  );
}
