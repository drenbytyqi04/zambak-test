// Të dhënat e projektit. Ndrysho këtu emrin, kontaktet dhe tekstet.
// Fushat e shënuara me "TODO" janë vlera provizore deri sa t'i konfirmojë klienti.

export const site = {
  name: "Zambak Living",
  tagline: "Jetesë moderne në zemër të Prizrenit",
  city: "Prizren",
  investor: "NITI Construction",
  architects: "Luan Dalipi, ark · Ramadan Aliu, ida",
  description:
    "Zambak Living është kompleks banesor me katër objekte në Prizren: banesa 1+1 deri 1+3, lokale afariste në përdhesë, parking nëntokësor dhe hapësira të gjelbra.",
  url: "https://zambak-living.example", // TODO: domeni i vërtetë

  // Numri i kateve me banesa (kati karakteristik përsëritet). TODO: konfirmo me klientin.
  residentialFloors: 6,

  contact: {
    phone: "+383 00 000 000", // TODO
    whatsapp: "38300000000", // TODO: vetëm shifra, pa +
    email: "info@zambak-living.example", // TODO
    address: "Prizren, Kosovë", // TODO: adresa e saktë
    mapsUrl: "https://maps.google.com/?q=Prizren", // TODO: pin i saktë
  },

  social: {
    facebook: "", // TODO
    instagram: "", // TODO
  },

  // Vendos renderimin e vërtetë në public/images/ dhe ndrysho rrugën këtu.
  heroImage: "/images/hero-placeholder.svg",

  // Distancat: TODO zëvendëso me vlerat reale.
  distances: [
    { label: "Qendra e qytetit", value: "5 min" },
    { label: "Shkolla më e afërt", value: "3 min" },
    { label: "Spitali", value: "8 min" },
    { label: "Qendra tregtare", value: "4 min" },
  ],

  // VETËM PËR TEST: fjalëkalimi i panelit. Me Supabase zëvendësohet me login të vërtetë.
  adminDemoPassword: "zambak2026",
} as const;

export const whatsappLink = (text: string) =>
  `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(text)}`;
