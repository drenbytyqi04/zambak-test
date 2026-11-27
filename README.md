# Zambak Living: faqja e projektit (version test)

Next.js 16 + Tailwind CSS 4 + Motion.

```bash
npm install
npm run dev      # http://localhost:3000
```

- `/` faqja kryesore
- `/banesat` harta interaktive e banesave dhe lokaleve (filtra + planimetri)
- `/admin` paneli për ndryshimin e statusit dhe çmimit (fjalëkalimi test: `src/config/site.ts`)

## Ku ndryshohen të dhënat

- `src/config/site.ts`: emri, kontaktet, WhatsApp, distancat, numri i kateve, foto hero
- `src/data/apartments.ts`: banesat e katit karakteristik dhe lokalet (nga planimetritë)
- `public/plans/`: planimetritë si imazhe
- `public/images/`: renderimet. Vendos renderimin te `public/images/` dhe ndrysho `heroImage`.

## Version test vs. prodhim

Ndryshimet në panel ruhen tani në `localStorage`, pra vetëm në shfletuesin e adminit.
Për prodhim, `src/lib/store.ts` lidhet me Supabase (tabela `units` + Auth + Realtime),
pa ndryshuar komponentët.
