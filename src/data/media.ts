// Materiale shtesë për çdo tip banese (i njëjti tip përsëritet në çdo kat).
// Çelësi: "O{objekti}-{kodi}", p.sh. "O3-B5".
//  - plan3d: imazh i planimetrisë 3D me mobilim (vendose te public/plans/3d/)
//  - tour360: link "embed" nga Kuula / Matterport / etj. për turin virtual 360°
// Kur një fushë mungon, skeda përkatëse shfaq "së shpejti".

// Modeli 3D interaktiv gjenerohet për çdo banesë me scripts/model3d.py (public/plans/3d/).
// Nëse jepet edhe plan3d (renderim fotorealist), shfaqet si opsion i dytë te skeda 3D.
export type UnitMedia = { plan3d?: string; tour360?: string };

export const UNIT_MEDIA: Record<string, UnitMedia> = {
  // Shembull:
  // "O1-B1": { plan3d: "/plans/3d/O1-B1.webp", tour360: "https://kuula.co/share/collection/XXXX?fs=1&vr=1&thumbs=1" },
};

export const mediaKey = (building: number, code: string) => `O${building}-${code}`;
