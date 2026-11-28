# Gjeneron modelin 3D të një banese nga planimetria PDF e arkitektit.
#
#   PLANS_DIR=/rruga/te/pdf-të python3 scripts/model3d.py <objekti> <kodi> <sipërfaqja_m2>
#
# Dalja (public/plans/3d/):
#   O{b}-{kodi}.json        muret, dritaret, hyrja, dhomat dhe mobiljet (në metra)
#   O{b}-{kodi}-floor.webp  dyshemeja: dru / pllaka / gur sipas dhomës
import json, os, re, sys

import cv2
import numpy as np
import pymupdf
from PIL import Image

PLANS = os.environ.get("PLANS_DIR", "./plans-pdf/")
FILES = {
    1: "dc4184ee-2._Objekti_1-_Kati_Karakteristik_me_ndryshime.pdf",
    2: "940398f3-Objekti_2_-_Kati_karakteristik_me_ndryshime.pdf",
    3: "49d6d7ba-01.Objekti_3-_Kati_Karaktristik.pdf",
    4: "497e1ba2-01.Objekti_4_-_Kati_karakteristik.pdf",
}
OUT = "public/plans/3d"
DEBUG = bool(os.environ.get("DEBUG"))
PPM = 50  # pikselë për metër në rrjetën e punës

ROOM_TYPES = [  # (regex mbi emrin e dhomës, tipi)
    (r"ditor.*tryez|tryez.*ditor", "living_dining"),
    (r"ditor", "living"),
    (r"kuzhin", "kitchen"),
    (r"gjumi", "bedroom"),
    (r"banj", "bath"),
    (r"^wc", "wc"),
    (r"loxh|terras|ballkon", "loggia"),
    (r"garder", "storage"),
    (r"depo", "storage"),
    (r"korid|parahyr|hyrj", "hall"),
]
FLOOR_OF = {"bath": "tile", "wc": "tile", "loggia": "stone"}


def room_type(name):
    n = name.lower()
    for rx, t in ROOM_TYPES:
        if re.search(rx, n):
            return t
    return "hall"


# ---------------------------------------------------------------- hyrja
b, code, area = int(sys.argv[1]), sys.argv[2], float(sys.argv[3])
N_BED = int(sys.argv[4].split("+")[1]) if len(sys.argv) > 4 else None  # p.sh. "1+2" → 2 dhoma gjumi
page = pymupdf.open(os.path.join(PLANS, FILES[b]))[0]
z0 = 2600 / page.rect.width
geo = open("src/data/geometry.ts").read()
blk = re.search(rf"  {b}: \{{(.*?)\n  \}}", geo, re.S).group(1)
poly = np.array([[int(v) for v in q.split(",")] for q in re.search(rf'{code}: "([^"]+)"', blk).group(1).split()], float) / z0
mpp = (area / cv2.contourArea(poly.astype(np.float32))) ** 0.5  # metra për pt

# ---------------------------------------------------------------- muret (rrjeta e hollë, S px/pt)
S, pad = 8, 4
x0, y0 = poly.min(0) - pad
x1, y1 = poly.max(0) + pad
W, H = int((x1 - x0) * S), int((y1 - y0) * S)
P = lambda pt: [(pt.x - x0) * S, (pt.y - y0) * S]
lines = np.zeros((H, W), np.uint8)
fills = np.zeros((H, W), np.uint8)
clip = pymupdf.Rect(x0, y0, x1, y1)
for d in page.get_drawings():
    if not d["rect"].intersects(clip):
        continue
    col, fill, w = d.get("color"), d.get("fill"), d.get("width") or 0
    isfill = d["type"] == "f" and fill and fill[0] < 0.9
    isline = col and (abs(col[0] - 0.24) < 0.01 and w < 0.1 or abs(col[0] - 0.22) < 0.01)
    if not (isfill or isline):
        continue
    for it in d["items"]:
        if it[0] == "l":
            seg = [it[1], it[2]]
        elif it[0] == "re":
            r = it[1]; seg = [r.tl, r.tr, r.br, r.bl, r.tl]
        elif it[0] == "qu":
            q = it[1]; seg = [q.ul, q.ur, q.lr, q.ll, q.ul]
        elif it[0] == "c":
            seg = [it[1], it[2], it[3], it[4]]
        else:
            continue
        a = np.array([P(s) for s in seg], np.int32)
        if isfill:
            cv2.fillPoly(fills, [a], 255)
        else:
            cv2.polylines(lines, [a], False, 255, 1)
dens = cv2.boxFilter((lines > 0).astype(np.float32), -1, (31, 31))
wall = ((dens > 0.04) * 255).astype(np.uint8)
wall = cv2.morphologyEx(wall, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (21, 21)))
wall = cv2.bitwise_or(wall, fills)
um = np.zeros((H, W), np.uint8)
cv2.fillPoly(um, [((poly - [x0, y0]) * S).astype(np.int32)], 255)
wall = cv2.bitwise_and(wall, cv2.dilate(um, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))))
wall = cv2.morphologyEx(wall, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (7, 7)))

r2m = lambda v: round(float(v), 3)
toM = lambda c: [[r2m(x / S * mpp), r2m(y / S * mpp)] for x, y in c.reshape(-1, 2)]
cs, hier = cv2.findContours(wall, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
walls = []
for i, c in enumerate(cs):
    if hier[0][i][3] != -1 or cv2.contourArea(c) < 150:
        continue
    holes, j = [], hier[0][i][2]
    while j != -1:
        h = cv2.approxPolyDP(cs[j], 2.5, True)
        if cv2.contourArea(h) > 100:
            holes.append(toM(h))
        j = hier[0][j][0]
    walls.append({"outer": toM(cv2.approxPolyDP(c, 2.5, True)), "holes": holes})

# ---------------------------------------------------------------- rrjeta e punës në metra (PPM px/m)
Wm, Hm = W / S * mpp, H / S * mpp
GW, GH = int(Wm * PPM), int(Hm * PPM)
g_wall = cv2.resize(wall, (GW, GH), interpolation=cv2.INTER_AREA) > 60
g_unit = cv2.resize(um, (GW, GH), interpolation=cv2.INTER_NEAREST) > 0
free = g_unit & ~g_wall
pt2g = lambda x, y: (int((x - x0) * mpp * PPM), int((y - y0) * mpp * PPM))

# ---------------------------------------------------------------- dritaret dhe dyert në perimetër
near = cv2.dilate(g_wall.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(0.35 * PPM),) * 2)) > 0
ring = (poly - [x0, y0]) * mpp * PPM
windows, doors = [], []
for i in range(len(ring)):
    a, c2 = ring[i], ring[(i + 1) % len(ring)]
    L = np.hypot(*(c2 - a))
    n = max(int(L / (0.05 * PPM)), 2)
    ts = np.linspace(0, 1, n)
    cov = []
    for t in ts:
        x, y = (a + (c2 - a) * t).astype(int)
        cov.append(0 <= y < GH and 0 <= x < GW and near[y, x])
    j = 0
    while j < n:
        if cov[j]:
            j += 1
            continue
        k = j
        while k < n and not cov[k]:
            k += 1
        run = (ts[k - 1] - ts[j]) * L / PPM
        pa_, pb_ = (a + (c2 - a) * ts[j]) / PPM, (a + (c2 - a) * ts[k - 1]) / PPM
        seg = [[r2m(pa_[0]), r2m(pa_[1])], [r2m(pb_[0]), r2m(pb_[1])]]
        if run > 1.15:
            windows.append(seg)
        elif run > 0.6:
            doors.append(seg)
        j = k

# ---------------------------------------------------------------- dhomat: etiketat e PDF + rritje nga etiketat
labels = []
dct = page.get_text("dict")
flat = [l for bl in dct["blocks"] for l in bl.get("lines", [])]
for i, ln in enumerate(flat):
    txt = "".join(s["text"] for s in ln["spans"]).strip()
    if not txt or txt.lower().startswith("sneto") or not re.search(
        r"(?i)gjumi|ditor|banj|^wc|kuzhin|loxh|korid|depo|parahyr|garder|tryez", txt
    ):
        continue
    bx = ln["bbox"]
    cx, cy = (bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2
    if cv2.pointPolygonTest(poly.astype(np.float32), (cx, cy), False) < 0:
        continue
    sneto = None
    for ln2 in flat:
        t2 = "".join(s["text"] for s in ln2["spans"])
        m = re.search(r"Sneto:\s*([\d.]+)", t2)
        b2 = ln2["bbox"]
        if m and 0 <= b2[1] - bx[1] < 14 and abs((b2[0] + b2[2]) / 2 - cx) < 30:
            sneto = float(m.group(1))
            break
    labels.append({"name": re.sub(r"\s+", " ", txt), "x": cx, "y": cy, "area": sneto})

# Për ndarjen e dhomave mbyllim virtualisht hapjet e dyerve (≤1,1 m në vijë me murin)
gw8 = g_wall.astype(np.uint8)
Lk = int((1.1 if labels else 1.7) * PPM)
barrier = gw8 | cv2.morphologyEx(gw8, cv2.MORPH_CLOSE, np.ones((1, Lk), np.uint8)) | cv2.morphologyEx(gw8, cv2.MORPH_CLOSE, np.ones((Lk, 1), np.uint8))
room_free = g_unit & (barrier == 0)

kern = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
if labels:
    seeds = np.zeros((GH, GW), np.int32)
    for k, lb in enumerate(labels, 1):
        gx, gy = pt2g(lb["x"], lb["y"])
        cv2.circle(seeds, (gx, gy), 4, k, -1)
    seeds[~room_free] = 0
    reg = seeds.copy()
else:
    # Planimetri pa emra dhomash (Objekti 3 dhe 4): dhomat njihen nga gjeometria
    # Ndarje sipas ngushtimeve: bërthamat e dhomave (pikat > 0,55 m larg mureve) rriten
    # njëkohësisht brenda hapësirës së lirë; kufijtë bien te dyert dhe kalimet e ngushta.
    dist = cv2.distanceTransform(free.astype(np.uint8), cv2.DIST_L2, 5) / PPM
    # dy nivele bërthamash: >0,85 m për dhomat e mëdha (ndahen edhe te dyert e xhamit),
    # >0,55 m për dhomat e vogla (banjo, korridor) që s'kanë bërthamë të madhe
    n_big, big = cv2.connectedComponents((dist > 0.85).astype(np.uint8), connectivity=4)
    n_sm, sm = cv2.connectedComponents((dist > 0.55).astype(np.uint8), connectivity=4)
    cc = big.copy()
    n_cc = n_big
    for i in range(1, n_sm):
        m = sm == i
        if not (big[m] > 0).any():
            cc[m] = n_cc
            n_cc += 1
    for _ in range(3000):
        changed = False
        for i in range(1, n_cc):
            grow = (cv2.dilate((cc == i).astype(np.uint8), kern) > 0) & free & (cc == 0)
            if grow.any():
                cc[grow] = i
                changed = True
        if not changed:
            break
    # copat shumë të vogla bashkohen me fqinjin më të madh
    for i in range(1, n_cc):
        m = cc == i
        if 0 < m.sum() < 1.2 * PPM * PPM:
            nb = np.unique(cc[(cv2.dilate(m.astype(np.uint8), kern, iterations=2) > 0) & ~m])
            nb = [j for j in nb if j > 0]
            if nb:
                cc[m] = max(nb, key=lambda j: (cc == j).sum())
    comps = [i for i in range(1, n_cc) if (cc == i).sum() >= 1.0 * PPM * PPM]
    reg = np.zeros((GH, GW), np.int32)
    outside = ~g_unit
    reach = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))  # vetëm fqinjët që prekin (jo përmes murit)
    info = []
    for k, i in enumerate(comps, 1):
        m = cc == i
        reg[m] = k
        a = m.sum() / PPM**2
        ys, xs = np.nonzero(m)
        bw, bh = (xs.max() - xs.min()) / PPM, (ys.max() - ys.min()) / PPM
        ring_ = cv2.dilate(m.astype(np.uint8), kern, iterations=3).astype(bool) & ~m
        out_frac = (ring_ & outside).sum() / max(ring_.sum(), 1)
        info.append({"k": k, "m": m, "a": a, "r": float(dist[m].max()), "short": min(bw, bh), "long": max(bw, bh), "out": out_frac,
                     "x": xs.mean() / PPM, "y": ys.mean() / PPM})
    for it in info:
        near_ = cv2.dilate(it["m"].astype(np.uint8), reach) > 0
        it["nb"] = {o["k"] for o in info if o["k"] != it["k"] and (near_ & o["m"] & free).sum() >= 0.55 * PPM * 2}
    biggest = max(info, key=lambda i: i["a"]) if info else None
    for it in info:
        a, sh, lg = it["a"], it["short"], it["long"]
        r = it["r"]  # gjysma e gjerësisë më të madhe të lirë (m)
        if it is biggest:
            name = "Qëndrimi ditor & Tryezaria"
        elif a < 1.6:
            name = "Depo"
        elif sh < 2.2 and it["out"] > 0.3 and a < 10:
            name = "Loxhë"
        elif a < 6.5 and lg < 3.2:
            name = "WC" if a < 3.6 else "Banjo"
        elif r < 0.8 and lg >= 2.6:
            name = "Koridori"
        elif a >= 6.5:
            name = "Dhomë gjumi"
        else:
            name = "Koridori"
        it["name"] = name
    if N_BED is not None:
        beds = sorted([i for i in info if i["name"] == "Dhomë gjumi"], key=lambda i: -i["a"])
        for extra in beds[N_BED:]:
            extra["name"] = "Koridori"
    for it in info:
        labels.append({"name": it["name"], "x": None, "y": None, "area": None})
for _ in range(2000):
    changed = False
    for k in range(1, len(labels) + 1):
        grow = cv2.dilate((reg == k).astype(np.uint8), kern) > 0
        add = grow & room_free & (reg == 0)
        if add.any():
            reg[add] = k
            changed = True
    if not changed:
        break
if DEBUG:
    vis = np.zeros((GH, GW, 3), np.uint8)
    vis[g_unit] = (60, 60, 60)
    rngc = np.random.default_rng(1)
    for kk in range(1, len(labels) + 1):
        vis[reg == kk] = rngc.integers(80, 255, 3)
    vis[g_wall] = (255, 255, 255)
    vis[(barrier > 0) & ~g_wall] = (0, 0, 255)
    cv2.imwrite("/tmp/claude-0/-home-user-zambak-test/406c0b11-0186-5534-8b5a-da2e59ecde9f/scratchpad/dbg-mask.png", vis)
# Pikselët e hapjeve (të mbyllura virtualisht) i jep dhomës fqinje më të afërt
for _ in range(int(0.4 * PPM)):
    for k in range(1, len(labels) + 1):
        grow = cv2.dilate((reg == k).astype(np.uint8), kern) > 0
        reg[grow & free & (reg == 0)] = k

# Dyert e brendshme: hapjet në barrierë ku takohen dy dhoma (kalime deri 1,3 m)
door_px = (barrier > 0) & free
door_zone = np.zeros((GH, GW), bool)
n_cc, cc, st, _ = cv2.connectedComponentsWithStats(door_px.astype(np.uint8), 8)
for i in range(1, n_cc):
    w_, h_ = st[i][2], st[i][3]
    if max(w_, h_) <= 1.3 * PPM and st[i][4] > 0.1 * PPM * PPM * 0.3:
        cx_, cy_ = st[i][0] + w_ / 2, st[i][1] + h_ / 2
        cv2.circle(dz := door_zone.astype(np.uint8), (int(cx_), int(cy_)), int(0.75 * PPM), 1, -1)
        door_zone = dz > 0
for (ax, ay), (bx_, by_) in doors:
    cv2.circle(door_zone_u8 := door_zone.astype(np.uint8), (int((ax + bx_) / 2 * PPM), int((ay + by_) / 2 * PPM)), int(1.0 * PPM), 1, -1)
    door_zone = door_zone_u8 > 0

# ---------------------------------------------------------------- mobiljet
occupied = np.zeros((GH, GW), bool)
# "Mur" për shpinën e mobiljeve: mur i vërtetë ose jashtë banesës (jo dhomë fqinje pa mur)
solid_mask = cv2.dilate((g_wall | ~g_unit).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(0.12 * PPM),) * 2)) > 0


def rect_mask(cx, cy, w, d, rot):
    m = np.zeros((GH, GW), np.uint8)
    box = cv2.boxPoints(((cx * PPM, cy * PPM), (w * PPM, d * PPM), -np.degrees(rot)))
    cv2.fillPoly(m, [box.astype(np.int32)], 1)
    return m > 0


def local_grid(w, d, step=0.08):
    us = np.linspace(-w / 2 + 0.02, w / 2 - 0.02, max(int(w / step), 2))
    vs = np.linspace(-d / 2 + 0.02, d / 2 - 0.02, max(int(d / step), 2))
    U, V = np.meshgrid(us, vs)
    return U.ravel(), V.ravel()


def sample(mask, cx, cy, rot, U, V):
    """Vlerat e maskës në pikat lokale (U, V) të objektit. v<0 = drejt shpinës."""
    c, s_ = np.cos(rot), np.sin(rot)
    X = ((cx + U * c - V * s_) * PPM).astype(int)
    Y = ((cy + U * s_ + V * c) * PPM).astype(int)
    ok = (X >= 0) & (X < GW) & (Y >= 0) & (Y < GH)
    out = np.zeros(len(U), bool)
    out[ok] = mask[Y[ok], X[ok]]
    return out


def place_wall(room, w, d, prefer=None, clearance=0.0):
    """Vendos një objekt me shpinë te muri. rot: 0 = shpina në veri (y-), objekti shikon jug."""
    ys, xs = np.nonzero(room)
    if len(xs) == 0:
        return None
    rx0, rx1, ry0, ry1 = xs.min() / PPM, xs.max() / PPM, ys.min() / PPM, ys.max() / PPM
    inner = cv2.erode(room.astype(np.uint8), kern, iterations=1) > 0
    blocked = occupied | door_zone
    U, V = local_grid(w, d)
    bu = np.linspace(-w * 0.45, w * 0.45, 9)
    bv = np.full_like(bu, -d / 2 - 0.08)
    if clearance:
        cu, cv_ = local_grid(w, clearance, 0.15)
        cv_ = cv_ + d / 2 + clearance / 2
    best, best_s = None, -1e9
    mx, my = (rx0 + rx1) / 2, (ry0 + ry1) / 2
    for rot in (0, np.pi / 2, np.pi, -np.pi / 2):
        ww, dd = (w, d) if abs(np.sin(rot)) < 0.5 else (d, w)
        for cy in np.arange(ry0 + dd / 2, ry1 - dd / 2 + 1e-6, 0.05):
            for cx in np.arange(rx0 + ww / 2, rx1 - ww / 2 + 1e-6, 0.05):
                if not sample(inner, cx, cy, rot, U, V).all():
                    continue
                if sample(blocked, cx, cy, rot, U, V).any():
                    continue
                solid = sample(solid_mask, cx, cy, rot, bu, bv).mean()
                if solid < 0.85:
                    continue
                if clearance and sample(room, cx, cy, rot, cu, cv_).mean() < 0.75:
                    continue
                score = solid * 2 - 0.15 * np.hypot(cx - mx, cy - my)
                if prefer is not None:
                    score += 3 * (1 - abs(((rot - prefer + np.pi) % (2 * np.pi)) - np.pi) / np.pi)
                if score > best_s:
                    best_s, best = score, (cx, cy, rot)
    if DEBUG and best is None:
        print("  nuk u vendos", w, d)
    return best


def place_center(room, w, d):
    inner = room & ~occupied & ~door_zone
    dist = cv2.distanceTransform(inner.astype(np.uint8), cv2.DIST_L2, 5)
    best = None
    for rot in (0, np.pi / 2):
        need = (min(w, d) / 2) * PPM
        if dist.max() < need:
            continue
        ys, xs = np.nonzero(dist >= need)
        for y, x in zip(ys[:: max(len(ys) // 400, 1)], xs[:: max(len(xs) // 400, 1)]):
            m = rect_mask(x / PPM, y / PPM, w, d, rot)
            if (m & ~inner).sum() == 0:
                s = dist[y, x]
                if best is None or s > best[3]:
                    best = (x / PPM, y / PPM, rot, s)
    return best[:3] if best else None


furniture = []


def add(kind, pos, w, d, **extra):
    if pos is None:
        return None
    cx, cy, rot = pos
    occupied[:] |= rect_mask(cx, cy, w, d, rot)
    furniture.append({"kind": kind, "x": r2m(cx), "y": r2m(cy), "w": w, "d": d, "rot": r2m(rot), **extra})
    return pos


# Hapësirat "open space": ditori dhe kuzhina pa mur mes tyre bashkohen për vendosjen e mobiljeve
OPEN = {"living", "living_dining", "kitchen"}
open_union = {}
for k, lb in enumerate(labels, 1):
    if room_type(lb["name"]) not in OPEN:
        continue
    u = reg == k
    for j, lb2 in enumerate(labels, 1):
        if j == k or room_type(lb2["name"]) not in OPEN:
            continue
        touch = (cv2.dilate((reg == j).astype(np.uint8), kern) > 0) & (reg == k)
        if touch.sum() > 1.3 * PPM:
            u = u | (reg == j)
    open_union[k] = u

rooms = []
PRIO = {"kitchen": 0, "living_dining": 1, "living": 1}
for k, lb in sorted(enumerate(labels, 1), key=lambda kl: PRIO.get(room_type(kl[1]["name"]), 2)):
    own = reg == k
    if own.sum() < 0.8 * PPM * PPM:
        continue
    room = open_union.get(k, own)
    t = room_type(lb["name"])
    ys, xs = np.nonzero(own)
    a_m2 = lb["area"] or own.sum() / PPM**2
    if lb["area"] is None:
        lb["area"] = round(own.sum() / PPM**2, 1)
    rooms.append({"name": lb["name"], "type": t, "area": lb["area"], "x": r2m(xs.mean() / PPM), "y": r2m(ys.mean() / PPM),
                  "dims": [r2m((xs.max() - xs.min()) / PPM), r2m((ys.max() - ys.min()) / PPM)], "k": k})
    W2 = lambda *a, **kw: place_wall(own, *a, **kw) or place_wall(room, *a, **kw)
    C2 = lambda *a: place_center(own, *a) or place_center(room, *a)
    if t in ("living", "living_dining"):
        sofa = add("sofa", W2(2.3, 0.95, clearance=1.6), 2.3, 0.95)
        if sofa:
            tvrot = sofa[2] + np.pi
            add("tv", place_wall(room, 1.8, 0.45, prefer=tvrot) or W2(1.8, 0.45), 1.8, 0.45)
            sx, sy, sr = sofa
            fx, fy = sx - np.sin(sr) * 1.35, sy + np.cos(sr) * 1.35
            rug = rect_mask(fx, fy, 2.4, 1.7, sr)
            if (rug & ~room).sum() < rug.sum() * 0.1:
                furniture.append({"kind": "rug", "x": r2m(fx), "y": r2m(fy), "w": 2.4, "d": 1.7, "rot": r2m(sr)})
                furniture.append({"kind": "coffee", "x": r2m(fx), "y": r2m(fy), "w": 1.0, "d": 0.6, "rot": r2m(sr)})
                occupied[:] |= rect_mask(fx, fy, 2.4, 1.7, sr)
        if t == "living_dining" and not any(room_type(l["name"]) == "kitchen" for l in labels):
            for L in (2.6, 2.0, 1.6):
                if add("counter", W2(L, 0.62, clearance=0.9), L, 0.62):
                    break
        add("armchair", W2(0.85, 0.85), 0.85, 0.85)
        if t == "living_dining" or (a_m2 > 24 and not any(f["kind"] == "dining" for f in furniture)):
            add("dining", C2(1.8, 1.6), 1.6, 0.9)
    elif t == "kitchen":
        for L in (3.0, 2.4, 1.8, 1.2):
            if add("counter", W2(L, 0.62, clearance=0.9), L, 0.62):
                break
        for dw, dd in ((1.8, 1.6), (1.4, 1.5), (1.1, 1.3)):
            if add("dining", C2(dw, dd), dw - 0.2, 0.9 if dd >= 1.5 else 0.75):
                break
    elif t == "bedroom":
        bw = 1.6 if a_m2 >= 11 else 1.2
        bed = add("bed", place_wall(room, bw + 1.0, 2.05, clearance=0.6), bw + 1.0, 2.05, bedw=bw)
        if a_m2 >= 9.5:
            for L in (1.8, 1.4, 1.0):
                if add("wardrobe", place_wall(room, L, 0.6, clearance=0.7), L, 0.6):
                    break
    elif t == "bath":
        if a_m2 >= 4.0:
            add("bathtub", place_wall(room, 1.7, 0.75), 1.7, 0.75)
        else:
            add("shower", place_wall(room, 0.9, 0.9), 0.9, 0.9)
        add("vanity", place_wall(room, 0.8, 0.5, clearance=0.5), 0.8, 0.5)
        add("toilet", place_wall(room, 0.45, 0.65, clearance=0.4), 0.45, 0.65)
    elif t == "wc":
        add("toilet", place_wall(room, 0.45, 0.65, clearance=0.4), 0.45, 0.65)
        add("vanity", place_wall(room, 0.5, 0.4), 0.5, 0.4)
    elif t == "loggia":
        add("lounge", place_center(room, 1.6, 0.8), 1.6, 0.8)
    elif t == "storage":
        for L in (1.6, 1.0, 0.6):
            if add("shelf", place_wall(room, L, 0.45), L, 0.45):
                break

# Numërtimi i dhomave: së pari ditori/kuzhina, pastaj korridori, banjat, dhomat, loxhat
order = {"living_dining": 0, "living": 0, "kitchen": 1, "hall": 2, "bath": 3, "wc": 3, "bedroom": 4, "storage": 5, "loggia": 6}
rooms.sort(key=lambda r: (order[r["type"]], r["y"], r["x"]))
for i, r in enumerate(rooms, 1):
    r["n"] = i

# Hyrja: dera e perimetrit më afër korridorit/parahyrjes
entrance = None
halls = [r for r in rooms if r["type"] == "hall"] or rooms
if doors and halls:
    def dscore(dr):
        mx, my = (dr[0][0] + dr[1][0]) / 2, (dr[0][1] + dr[1][1]) / 2
        return min(np.hypot(mx - h["x"], my - h["y"]) for h in halls)
    dr = min(doors, key=dscore)
    mx, my = (dr[0][0] + dr[1][0]) / 2, (dr[0][1] + dr[1][1]) / 2
    nx, ny = dr[1][1] - dr[0][1], -(dr[1][0] - dr[0][0])
    nl = np.hypot(nx, ny) or 1
    nx, ny = nx / nl, ny / nl
    gx, gy = int((mx + nx * 0.4) * PPM), int((my + ny * 0.4) * PPM)
    if 0 <= gx < GW and 0 <= gy < GH and g_unit[gy, gx]:
        nx, ny = -nx, -ny  # normalja duhet të dalë jashtë banesës
    entrance = {"x": r2m(mx), "y": r2m(my), "dx": r2m(-nx), "dy": r2m(-ny)}

# ---------------------------------------------------------------- dyshemeja
TPM = 120  # pikselë teksture për metër
TW, TH = int(Wm * TPM), int(Hm * TPM)
rng = np.random.default_rng(b * 100 + int(code[1:]))
tex = np.zeros((TH, TW, 3), np.float32)
tex[:] = (236, 231, 221)

wood = np.zeros((TH, TW, 3), np.float32)
pw, pl = int(0.19 * TPM), int(1.4 * TPM)
horizontal = Wm >= Hm
A, B = (TW, TH) if horizontal else (TH, TW)
tmp = np.zeros((B, A, 3), np.float32)
for row in range(0, B, pw):
    off = rng.integers(0, pl)
    for col in range(-off, A, pl):
        base = np.array([205, 172, 128]) * rng.uniform(0.9, 1.06)
        tmp[row:row + pw, max(col, 0):col + pl] = base
        tmp[row:row + pw, max(col, 0):max(col, 0) + 2] *= 0.82
    tmp[row:row + 1] *= 0.8
grain = cv2.GaussianBlur(rng.normal(0, 1, (B, A)).astype(np.float32), (0, 0), sigmaX=8, sigmaY=0.6)
tmp *= (1 + grain[..., None] * 0.05)
wood = tmp if horizontal else tmp.transpose(1, 0, 2)

tile = np.full((TH, TW, 3), (226, 224, 220), np.float32)
veins = cv2.GaussianBlur(rng.normal(0, 1, (TH, TW)).astype(np.float32), (0, 0), 6)
tile *= (1 + np.clip(veins, -2, 2)[..., None] * 0.04)
ts_ = int(0.6 * TPM)
tile[::ts_] *= 0.86
tile[:, ::ts_] *= 0.86

stone = np.full((TH, TW, 3), (178, 176, 170), np.float32)
stone *= (1 + rng.normal(0, 0.06, (TH, TW))[..., None])
stone[:: int(0.4 * TPM)] *= 0.88
stone[:, :: int(0.4 * TPM)] *= 0.88

regT = cv2.resize(reg.astype(np.float32), (TW, TH), interpolation=cv2.INTER_NEAREST).astype(np.int32)
unitT = cv2.resize(g_unit.astype(np.uint8), (TW, TH), interpolation=cv2.INTER_NEAREST) > 0
mat_of = {r["k"]: FLOOR_OF.get(r["type"], "wood") for r in rooms}
tex[unitT] = wood[unitT]
for k, m in mat_of.items():
    sel = regT == k
    tex[sel] = {"wood": wood, "tile": tile, "stone": stone}[m][sel]
tex = np.clip(tex, 0, 255).astype(np.uint8)
name = f"O{b}-{code}"
os.makedirs(OUT, exist_ok=True)
Image.fromarray(tex).save(f"{OUT}/{name}-floor.webp", quality=84)

# Vendi i numrit të dhomës: pika e lirë më larg mobiljeve dhe mureve
for r in rooms:
    freek = ((reg == r["k"]) & ~occupied).astype(np.uint8)
    if freek.any():
        dt = cv2.distanceTransform(freek, cv2.DIST_L2, 5)
        yy, xx = np.unravel_index(np.argmax(dt), dt.shape)
        r["lx"], r["ly"] = r2m(xx / PPM), r2m(yy / PPM)
    else:
        r["lx"], r["ly"] = r["x"], r["y"]
    r["name"] = re.sub(r"\s*&\s*", " & ", r["name"]).strip()
    r.pop("k")
json.dump(
    {"w": r2m(Wm), "h": r2m(Hm), "walls": walls, "windows": windows, "entrance": entrance, "rooms": rooms, "furniture": furniture},
    open(f"{OUT}/{name}.json", "w"),
)
print(name, "dhoma", len(rooms), "mobilje", len(furniture), "dritare", len(windows), "hyrja", bool(entrance),
      "| " + ", ".join(f'{r["n"]}:{r["type"]}' for r in rooms))
