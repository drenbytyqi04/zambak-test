"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// Modeli 3D i banesës, i gjeneruar nga planimetria (scripts/model3d.py): muret, dritaret,
// dyshemetë sipas dhomës, mobiljet, numrat e dhomave dhe hyrja. Njësitë janë metra.
type Ring = [number, number][];
type Room = { n: number; name: string; type: string; area: number | null; dims: [number, number]; lx: number; ly: number };
type Item = { kind: string; x: number; y: number; w: number; d: number; rot: number; bedw?: number };
type Model = {
  w: number;
  h: number;
  walls: { outer: Ring; holes: Ring[] }[];
  windows?: [[number, number], [number, number]][];
  entrance?: { x: number; y: number; dx: number; dy: number } | null;
  rooms?: Room[];
  furniture?: Item[];
};

const WALL_H = 1.5;
const SILL_H = 0.7;

/* ---------- materialet ---------- */
const mat = (color: number, roughness = 0.8, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const M = {
  wallTop: mat(0x33473a),
  wall: mat(0xfbfaf6, 0.9),
  fabric: mat(0xb5784a, 0.95),
  fabricLight: mat(0xc98f5f, 0.95),
  boucle: mat(0xe9e4da, 1),
  walnut: mat(0x5e4130, 0.6),
  oak: mat(0xc8a67a, 0.7),
  white: mat(0xf4f2ee, 0.5),
  porcelain: mat(0xfafafa, 0.25),
  stone: mat(0x4a4f4c, 0.4),
  marble: mat(0x8d9a92, 0.35),
  black: mat(0x1c1d1f, 0.3),
  chair: mat(0x24363b, 0.7),
  linen: mat(0xd8d1c4, 1),
  pillow: mat(0xf2eee7, 1),
  water: mat(0xcfe3ea, 0.1, { transparent: true, opacity: 0.85 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xbfd6dc, transparent: true, opacity: 0.28, roughness: 0.05 }),
  arrow: mat(0x8e9bb5, 0.6),
};

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
function cyl(r: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 32) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function rugTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#efe8dc";
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#2d2a27";
  g.lineWidth = 7;
  for (let r = 20; r < 720; r += 26) {
    g.beginPath();
    g.arc(-60, 560, r, 0, Math.PI * 2);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- mobiljet (koordinata lokale: x = gjerësia, z = thellësia, shpina në z = -d/2) ---------- */
function buildItem(it: Item): THREE.Object3D {
  const g = new THREE.Group();
  const { w, d } = it;
  const back = -d / 2;
  switch (it.kind) {
    case "sofa":
    case "armchair": {
      const f = it.kind === "sofa" ? M.fabric : M.boucle;
      g.add(box(w, 0.42, d, f));
      g.add(box(w, 0.42, 0.22, f, 0, 0.42, back + 0.11));
      g.add(box(0.2, 0.22, d, f, -w / 2 + 0.1, 0.42));
      g.add(box(0.2, 0.22, d, f, w / 2 - 0.1, 0.42));
      if (it.kind === "sofa") {
        g.add(box(w - 0.44, 0.1, d - 0.3, M.fabricLight, 0, 0.42, 0.08));
        g.add(box(0.42, 0.36, 0.14, M.pillow, -w / 2 + 0.5, 0.52, back + 0.3));
        g.add(box(0.42, 0.36, 0.14, M.linen, w / 2 - 0.5, 0.52, back + 0.3));
      }
      break;
    }
    case "tv":
      g.add(box(w, 0.42, d, M.walnut));
      g.add(box(w * 0.78, 0.55, 0.05, M.black, 0, 0.62, back + 0.06));
      break;
    case "rug": {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1 }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.006;
      m.receiveShadow = true;
      g.add(m);
      break;
    }
    case "coffee": {
      const t = cyl(0.5, 0.06, M.marble, 0, 0.34);
      t.scale.set(w, 1, d);
      const base = cyl(0.36, 0.34, M.walnut);
      base.scale.set(w, 1, d);
      g.add(base, t);
      break;
    }
    case "dining": {
      g.add(box(w, 0.05, d, M.marble, 0, 0.71));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.06, 0.71, 0.06, M.black, sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1)));
      const per = w >= 1.4 ? 2 : 1;
      for (const side of [-1, 1]) {
        for (let i = 0; i < per; i++) {
          const cx = per === 1 ? 0 : (i - 0.5) * (w / 2);
          const ch = new THREE.Group();
          ch.add(box(0.44, 0.46, 0.44, M.chair));
          ch.add(box(0.44, 0.42, 0.08, M.chair, 0, 0.46, -0.18));
          ch.position.set(cx, 0, side * (d / 2 + 0.22));
          ch.rotation.y = side > 0 ? Math.PI : 0;
          g.add(ch);
        }
      }
      break;
    }
    case "counter":
      g.add(box(w, 0.86, d, M.white));
      g.add(box(w + 0.02, 0.04, d + 0.02, M.stone, 0, 0.86));
      g.add(box(0.5, 0.012, 0.38, M.black, w * 0.22, 0.9, 0.02));
      g.add(box(0.6, 0.02, 0.4, mat(0x9aa0a3, 0.3), -w * 0.22, 0.89, 0.02));
      g.add(box(w, 0.5, 0.03, M.marble, 0, 0.9, back + 0.015));
      break;
    case "bed": {
      const bw = it.bedw ?? 1.6;
      g.add(box(bw, 0.3, d - 0.1, M.oak, 0, 0, 0.05));
      g.add(box(bw - 0.06, 0.2, d - 0.2, M.pillow, 0, 0.3, 0.06));
      g.add(box(bw + 0.02, 0.06, (d - 0.2) * 0.62, M.linen, 0, 0.5, 0.06 + (d - 0.2) * 0.19));
      g.add(box(bw + 0.1, 0.95, 0.08, M.oak, 0, 0, back + 0.04));
      for (const sx of bw > 1.3 ? [-0.38, 0.38] : [0]) g.add(box(0.6, 0.14, 0.38, M.pillow, sx * bw, 0.5, back + 0.32));
      for (const sx of [-1, 1]) {
        g.add(box(0.44, 0.42, 0.4, M.walnut, sx * (bw / 2 + 0.28), 0, back + 0.24));
        g.add(cyl(0.08, 0.28, M.white, sx * (bw / 2 + 0.28), 0.42, back + 0.24, 16));
      }
      break;
    }
    case "wardrobe":
      g.add(box(w, 1.4, d, mat(0xe7e1d6, 0.8)));
      for (let x = -w / 2 + w / Math.round(w / 0.5); x < w / 2 - 0.05; x += w / Math.round(w / 0.5)) g.add(box(0.01, 1.36, 0.01, M.walnut, x, 0.02, d / 2));
      break;
    case "bathtub":
      g.add(box(w, 0.55, d, M.porcelain));
      g.add(box(w - 0.14, 0.01, d - 0.14, M.water, 0, 0.5));
      break;
    case "shower":
      g.add(box(w, 0.05, d, M.porcelain));
      g.add(box(w, 1.3, 0.02, M.glass, 0, 0.05, d / 2 - 0.01));
      g.add(cyl(0.12, 0.02, mat(0xb8bcbf, 0.2), 0, 1.3, 0, 20));
      break;
    case "vanity":
      g.add(box(w, 0.8, d, M.walnut));
      g.add(box(Math.min(w - 0.1, 0.55), 0.12, d - 0.1, M.porcelain, 0, 0.8));
      g.add(box(w, 0.6, 0.02, mat(0xd7e3e6, 0.05, { metalness: 0.4 }), 0, 0.95, back + 0.01));
      break;
    case "toilet":
      g.add(box(0.38, 0.4, 0.42, M.porcelain, 0, 0, 0.08));
      g.add(box(0.4, 0.36, 0.17, M.porcelain, 0, 0.3, back + 0.09));
      break;
    case "lounge":
      for (const sx of [-1, 1]) {
        const c = new THREE.Group();
        c.add(box(0.6, 0.38, 0.6, M.boucle));
        c.add(box(0.6, 0.3, 0.12, M.boucle, 0, 0.38, -0.24));
        c.position.set(sx * 0.5, 0, 0);
        c.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
        g.add(c);
      }
      g.add(box(0.34, 0.42, 0.34, M.walnut));
      break;
    case "shelf":
      g.add(box(w, 1.4, d, M.oak));
      break;
  }
  return g;
}

function numberTile(n: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(20,36,26,0.92)";
  g.beginPath();
  g.arc(64, 64, 58, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#f2ede2";
  g.font = "600 70px system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(String(n), 64, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  // Gjithmonë i dukshëm (edhe pas mureve), si etiketë
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false }));
  m.scale.set(0.55, 0.55, 1);
  m.renderOrder = 10;
  return m;
}

function arrowMesh() {
  const s = new THREE.Shape();
  s.moveTo(-0.09, -0.75);
  s.lineTo(0.09, -0.75);
  s.lineTo(0.09, -0.28);
  s.lineTo(0.24, -0.28);
  s.lineTo(0, 0);
  s.lineTo(-0.24, -0.28);
  s.lineTo(-0.09, -0.28);
  s.closePath();
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s), M.arrow);
  m.rotation.x = -Math.PI / 2;
  return m;
}

const fmt = (v: number) => String(Math.round(v * 100) / 100).replace(".", ",");

export function Unit3D({ src, floor }: { src: string; floor: string }) {
  const box3 = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [rooms, setRooms] = useState<Room[]>([]);

  useEffect(() => {
    const el = box3.current!;
    let disposed = false;
    let raf = 0;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI * 0.45;
    controls.minDistance = 4;
    controls.maxDistance = 45;

    scene.add(new THREE.HemisphereLight(0xfffaf0, 0x8a8170, 1.5));
    const sun = new THREE.DirectionalLight(0xfff1dc, 2.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    fetch(src)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((m: Model) => {
        if (disposed) return;
        setRooms(m.rooms ?? []);
        const group = new THREE.Group();

        const tex = new THREE.TextureLoader().load(floor, () => setReady(true));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(m.w, m.h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
        ground.rotation.x = -Math.PI / 2;
        ground.position.set(m.w / 2, 0, m.h / 2);
        ground.receiveShadow = true;
        group.add(ground);

        // Muret: plan (x, y) → bota (x, lartësia, y)
        for (const wp of m.walls) {
          const s = new THREE.Shape(wp.outer.map(([x, y]) => new THREE.Vector2(x, -y)));
          s.holes = wp.holes.map((h) => new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, -y))));
          const g = new THREE.ExtrudeGeometry(s, { depth: WALL_H, bevelEnabled: false });
          g.rotateX(-Math.PI / 2);
          const mesh = new THREE.Mesh(g, [M.wallTop, M.wall]);
          mesh.castShadow = mesh.receiveShadow = true;
          group.add(mesh);
        }

        // Dritaret: parapet + xham
        for (const [[ax, ay], [bx, by]] of m.windows ?? []) {
          const len = Math.hypot(bx - ax, by - ay);
          if (len < 0.3) continue;
          const ang = Math.atan2(by - ay, bx - ax);
          const sill = new THREE.Mesh(new THREE.BoxGeometry(len, SILL_H, 0.16), M.wall);
          sill.position.set((ax + bx) / 2, SILL_H / 2, (ay + by) / 2);
          sill.rotation.y = -ang;
          sill.castShadow = sill.receiveShadow = true;
          const pane = new THREE.Mesh(new THREE.BoxGeometry(len, WALL_H - SILL_H, 0.03), M.glass);
          pane.position.set((ax + bx) / 2, SILL_H + (WALL_H - SILL_H) / 2, (ay + by) / 2);
          pane.rotation.y = -ang;
          group.add(sill, pane);
        }

        // Mobiljet
        for (const it of m.furniture ?? []) {
          const o = buildItem(it);
          o.position.set(it.x, 0, it.y);
          o.rotation.y = -it.rot;
          group.add(o);
        }

        // Numrat e dhomave
        for (const r of m.rooms ?? []) {
          const t = numberTile(r.n);
          t.position.set(r.lx, 0.35, r.ly);
          group.add(t);
        }

        // Shigjeta e hyrjes (jashtë derës, drejt brenda)
        if (m.entrance) {
          const { x, y, dx, dy } = m.entrance;
          const a = arrowMesh();
          a.scale.setScalar(1.6);
          a.position.set(x - dx * 0.35, 0.03, y - dy * 0.35);
          a.rotation.z = Math.atan2(-dx, -dy); // maja e shigjetës drejt (dx, dy)
          group.add(a);
        }

        group.position.set(-m.w / 2, 0, -m.h / 2);
        scene.add(group);
        const span = Math.max(m.w, m.h);
        const dist = (span / (2 * Math.tan((camera.fov * Math.PI) / 360))) * 1.05 * Math.max(1, 1.25 / camera.aspect);
        camera.position.copy(new THREE.Vector3(0.12, 0.8, 0.68).normalize().multiplyScalar(dist));
        controls.target.set(0, 0, 0);
        sun.position.set(-span * 0.6, span * 1.2, span * 0.4);
        const sc = sun.shadow.camera as THREE.OrthographicCamera;
        sc.left = sc.bottom = -span;
        sc.right = sc.top = span;
        sc.updateProjectionMatrix();
      })
      .catch(() => setReady(true));

    const loop = () => {
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, [src, floor]);

  return (
    <div>
      <div className="relative">
        <div ref={box3} className="aspect-[4/3] w-full cursor-grab overflow-hidden rounded-2xl bg-sand-50 active:cursor-grabbing" />
        {!ready && <div className="absolute inset-0 grid place-items-center text-sm text-ink/50">Duke ngarkuar modelin 3D…</div>}
      </div>
      <p className="mt-2 text-center text-xs text-ink/50">Tërhiqe për ta rrotulluar · rrota ose dy gishta për zoom</p>
      {rooms.length > 0 && (
        <ol className="mt-5 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {rooms.map((r) => (
            <li key={r.n} className="flex items-center gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-forest-900 text-xs font-semibold text-sand-50">{r.n}</span>
              <span className="text-forest-900">{r.name}</span>
              <span className="ml-auto text-ink/55">
                {r.area ? `${fmt(r.area)} m²` : ""}
                {["living", "living_dining", "bedroom", "kitchen"].includes(r.type) && ` · ${fmt(r.dims[0])} × ${fmt(r.dims[1])} m`}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
