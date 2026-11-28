// Materiale shtesë për çdo tip banese (i njëjti tip përsëritet në çdo kat).
// Çelësi: "O{objekti}-{kodi}", p.sh. "O3-B5".
//  - plan3d: imazh i planimetrisë 3D me mobilim (vendose te public/plans/3d/)
//  - tour360: link "embed" nga Kuula / Matterport / etj. për turin virtual 360°
// Kur një fushë mungon, skeda përkatëse shfaq "së shpejti".

//  - model3d: modeli 3D interaktiv i gjeneruar nga planimetria (public/plans/3d/O?-B?.json)
export type UnitMedia = { plan3d?: string; tour360?: string; model3d?: boolean };

export const UNIT_MEDIA: Record<string, UnitMedia> = {
  "O2-B3": { model3d: true }, // prova e parë
  // Shembull:
  // "O1-B1": { plan3d: "/plans/3d/O1-B1.webp", tour360: "https://kuula.co/share/collection/XXXX?fs=1&vr=1&thumbs=1" },
};

export const mediaKey = (building: number, code: string) => `O${building}-${code}`;
