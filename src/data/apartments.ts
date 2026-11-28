import { site } from "@/config/site";

export type Status = "lire" | "rezervuar" | "shitur";
export type Kind = "banese" | "lokal";

export type Unit = {
  id: string; // p.sh. "O1-K3-B5" ose "O2-L04"
  kind: Kind;
  building: number; // 1–4
  floor: number; // 0 = përdhesa
  code: string; // "B5" ose "L04"
  type: string; // "1+1", "1+2", "1+3" ose "Lokal"
  bedrooms: number;
  area: number; // m²
  status: Status;
  price: number | null; // € ose null = sipas kërkesës
  note?: string;
};

export const STATUS_LABEL: Record<Status, string> = {
  lire: "E lirë",
  rezervuar: "E rezervuar",
  shitur: "E shitur",
};

export const BUILDINGS = [1, 2, 3, 4] as const;

// Banesat e katit karakteristik, nga planimetritë e arkitektit (Sbruto e çdo banese).
const TYPICAL_FLOOR: Record<number, { code: string; type: string; area: number }[]> = {
  1: [
    { code: "B1", type: "1+2", area: 85.8 },
    { code: "B2", type: "1+2", area: 92.4 },
    { code: "B3", type: "1+2", area: 87.6 },
    { code: "B4", type: "1+2", area: 86.5 },
    { code: "B5", type: "1+2", area: 79.2 },
    { code: "B6", type: "1+2", area: 91.9 },
    { code: "B7", type: "1+3", area: 133.2 },
  ],
  2: [
    { code: "B1", type: "1+2", area: 96.9 },
    { code: "B2", type: "1+2", area: 88.9 },
    { code: "B3", type: "1+2", area: 86.0 },
    { code: "B4", type: "1+1", area: 66.5 },
    { code: "B5", type: "1+1", area: 72.1 },
    { code: "B6", type: "1+2", area: 97.5 },
    { code: "B7", type: "1+3", area: 108.9 },
  ],
  3: [
    { code: "B1", type: "1+1", area: 63.6 },
    { code: "B2", type: "1+2", area: 98.3 },
    { code: "B3", type: "1+2", area: 112.7 },
    { code: "B4", type: "1+2", area: 108.8 },
    { code: "B5", type: "1+2", area: 98.0 },
    { code: "B6", type: "1+2", area: 96.5 },
    { code: "B7", type: "1+2", area: 103.3 },
    { code: "B8", type: "1+3", area: 110.3 },
  ],
  4: [
    { code: "B1", type: "1+3", area: 121.1 },
    { code: "B2", type: "1+1", area: 63.1 },
    { code: "B3", type: "1+2", area: 91.3 },
    { code: "B4", type: "1+2", area: 86.4 },
    { code: "B5", type: "1+2", area: 88.5 },
    { code: "B6", type: "1+2", area: 86.8 },
    { code: "B7", type: "1+1", area: 55.9 },
    { code: "B8", type: "1+3", area: 109.8 },
  ],
};

// Lokalet afariste në përdhesë. `sold: true` = lokalet që në planimetri kanë pronar të shënuar.
const COMMERCIAL: Record<number, { code: string; area: number; sold?: boolean }[]> = {
  1: [
    { code: "L01", area: 142.98, sold: true },
    { code: "L02-03", area: 293.6 },
    { code: "L04", area: 59.05 },
    { code: "L05", area: 91.72 },
    { code: "L06", area: 91.07, sold: true },
    { code: "L07", area: 91.0, sold: true },
  ],
  2: [
    { code: "L01", area: 149.49, sold: true },
    { code: "L02", area: 52.0, sold: true },
    { code: "L03", area: 58.87 },
    { code: "L04", area: 152.64 },
    { code: "L05", area: 122.04 },
    { code: "L06", area: 143.03 },
  ],
  3: [
    { code: "L01", area: 134.0, sold: true },
    { code: "L02", area: 142.91 },
    { code: "L03", area: 117.16 },
    { code: "L04", area: 163.31 },
    { code: "L05", area: 72.79 },
    { code: "L06", area: 132.67 },
    { code: "L08", area: 170.7 },
  ],
  4: [
    { code: "L01", area: 204.6 },
    { code: "L02", area: 139.7 },
    { code: "L03", area: 90.3 },
    { code: "L04", area: 84.1 },
    { code: "L05", area: 67.0 },
    { code: "L06", area: 132.7 },
  ],
};

// Statuse demonstruese për banesat (deterministike), që harta të mos jetë e gjitha jeshile.
function demoStatus(seed: string): Status {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const r = ((h >>> 0) % 100) / 100;
  return r < 0.22 ? "shitur" : r < 0.3 ? "rezervuar" : "lire";
}

const bedroomsOf = (type: string) => Number(type.split("+")[1] ?? 0);

function build(): Unit[] {
  const units: Unit[] = [];
  for (const b of BUILDINGS) {
    for (const l of COMMERCIAL[b]) {
      units.push({
        id: `O${b}-${l.code}`,
        kind: "lokal",
        building: b,
        floor: 0,
        code: l.code,
        type: "Lokal",
        bedrooms: 0,
        area: l.area,
        status: l.sold ? "shitur" : "lire",
        price: null,
      });
    }
    for (let k = 1; k <= site.residentialFloors; k++) {
      for (const a of TYPICAL_FLOOR[b]) {
        const id = `O${b}-K${k}-${a.code}`;
        units.push({
          id,
          kind: "banese",
          building: b,
          floor: k,
          code: a.code,
          type: a.type,
          bedrooms: bedroomsOf(a.type),
          area: a.area,
          status: demoStatus(id),
          price: null,
        });
      }
    }
  }
  return units;
}

export const BASE_UNITS: Unit[] = build();

export const floorLabel = (f: number) => (f === 0 ? "Përdhesa" : `Kati ${f}`);
export const unitTitle = (u: Unit) =>
  u.kind === "lokal"
    ? `Lokali ${u.code} · Objekti ${u.building}`
    : `Banesa ${u.code} · Objekti ${u.building}, ${floorLabel(u.floor)}`;
export const planImage = (u: Pick<Unit, "building" | "floor">) =>
  `/plans/objekti-${u.building}-${u.floor === 0 ? "perdhesa" : "kati"}.webp`;
// Planimetria e vetë njësisë: prerje 2D për banesat, planimetria e përdhesës për lokalet.
export const unitPlanImage = (u: Pick<Unit, "kind" | "building" | "code" | "floor">) =>
  u.kind === "banese" ? `/plans/units/O${u.building}-${u.code}.webp` : planImage(u);

// Formatim manual (jo toLocaleString), që serveri dhe shfletuesi të japin të njëjtin tekst.
export const formatArea = (a: number) => `${String(Math.round(a * 10) / 10).replace(".", ",")} m²`;
export const formatPrice = (p: number | null) =>
  p == null ? "Sipas kërkesës" : `${String(Math.round(p)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} €`;
