"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Expand, Hand } from "lucide-react";
import { buildUnit, type Model, type Room } from "@/lib/unitScene";

// Turi virtual 360°: kamera në lartësinë e syve brenda modelit të banesës.
// Tërhiq për të parë përreth, rrota/dy gishta për zoom, kliko rrathët në dysheme ose butonat për të lëvizur.
const EYE = 1.55;

export function UnitTour({ src, floor }: { src: string; floor: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const goRef = useRef<(n: number) => void>(() => {});
  const [rooms, setRooms] = useState<Room[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState(true);

  useEffect(() => {
    const el = box.current!;
    let disposed = false;
    let raf = 0;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdfe8ec);
    const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 100);
    camera.rotation.order = "YXZ";
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb8ab98, 1.6));
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    // Shikimi
    let yaw = 0;
    let pitch = -0.05;
    let anim: { from: THREE.Vector3; to: THREE.Vector3; y0: number; y1: number; t0: number } | null = null;
    const hotspots: THREE.Mesh[] = [];
    const solids: THREE.Object3D[] = [];
    let model: Model | null = null;

    // Drejtimi i shikimit: nga brendësia e dhomës (qendra e saj), duke shmangur muret afër
    const viewYaw = (from: THREE.Vector3, room?: Room) => {
      const toC = room && Math.hypot(room.x - from.x, room.y - from.z) > 0.5 ? Math.atan2(-(room.x - from.x), -(room.y - from.z)) : null;
      let best = yaw, bestS = -1e9;
      const r = new THREE.Raycaster();
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        r.set(from, new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)));
        const d = r.intersectObjects(solids, false)[0]?.distance ?? 20;
        const s = Math.min(d, 4) + (toC === null ? 0 : 3 * Math.cos(a - toC));
        if (s > bestS) { bestS = s; best = a; }
      }
      return best;
    };

    const go = (n: number) => {
      const r = model?.rooms?.find((x) => x.n === n);
      if (!r || !model) return;
      const to = new THREE.Vector3(r.lx, EYE, r.ly);
      const y1 = viewYaw(to, r);
      const dy = ((((y1 - yaw + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
      anim = { from: camera.position.clone(), to, y0: yaw, y1: yaw + dy, t0: performance.now() };
      // dhomat e vogla (banjo, WC, depo): kënd më i gjerë dhe shikim pak poshtë
      const small = (r.area ?? 99) < 6.5;
      pitch = small ? -0.35 : -0.05;
      camera.fov = small ? 95 : 72;
      camera.updateProjectionMatrix();
      setActive(n);
    };
    goRef.current = go;

    fetch(src)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((m: Model) => {
        if (disposed) return;
        model = m;
        const group = buildUnit(m, floor, { tour: true, anisotropy: renderer.capabilities.getMaxAnisotropy(), onLoad: () => setReady(true) });
        scene.add(group);
        group.traverse((o) => solids.push(o));

        // Dritë në çdo dhomë + rrathë për lëvizje
        const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false });
        for (const r of (m.rooms ?? []).slice(0, 10)) {
          const l = new THREE.PointLight(0xfff3e2, 5, 9, 1.6);
          l.position.set(r.lx, 2.5, r.ly);
          scene.add(l);
        }
        for (const r of m.rooms ?? []) {
          const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 40), ringMat.clone());
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(r.lx, 0.02, r.ly);
          ring.userData.n = r.n;
          scene.add(ring);
          hotspots.push(ring);
        }
        const rs = m.rooms ?? [];
        setRooms(rs);
        const start = rs.find((r) => r.type.startsWith("living")) ?? rs[0];
        if (start) {
          camera.position.set(start.lx, EYE, start.ly);
          group.updateMatrixWorld(true);
          yaw = viewYaw(camera.position, start);
          setActive(start.n);
        }
      })
      .catch(() => setReady(true));

    // Tërheqja për të parë përreth
    const ray = new THREE.Raycaster();
    let down: { x: number; y: number; yaw: number; pitch: number } | null = null;
    let moved = false;
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY, yaw, pitch };
      moved = false;
      el.setPointerCapture(e.pointerId);
      setHint(false);
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.hypot(dx, dy) > 4) moved = true;
      const k = (camera.fov / el.clientHeight) * (Math.PI / 180);
      yaw = down.yaw + dx * k;
      pitch = THREE.MathUtils.clamp(down.pitch + dy * k, -1.3, 1.3);
    };
    const onUp = (e: PointerEvent) => {
      if (down && !moved) {
        const r = el.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
        const hit = ray.intersectObjects([...solids, ...hotspots], false)[0];
        if (hit && hotspots.includes(hit.object as THREE.Mesh)) go(hit.object.userData.n);
      }
      down = null;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camera.fov = THREE.MathUtils.clamp(camera.fov + e.deltaY * 0.04, 40, 90);
      camera.updateProjectionMatrix();
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });

    const loop = () => {
      if (anim) {
        const t = Math.min((performance.now() - anim.t0) / 800, 1);
        const s = t * t * (3 - 2 * t);
        camera.position.lerpVectors(anim.from, anim.to, s);
        yaw = anim.y0 + (anim.y1 - anim.y0) * s;
        if (t >= 1) anim = null;
      }
      camera.rotation.set(pitch, yaw, 0);
      for (const h of hotspots) {
        const d = h.position.distanceTo(new THREE.Vector3(camera.position.x, 0, camera.position.z));
        (h.material as THREE.MeshBasicMaterial).opacity = d < 0.6 ? 0 : 0.75;
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("wheel", onWheel);
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, [src, floor]);

  return (
    <div ref={wrap} className="relative overflow-hidden rounded-2xl bg-forest-950">
      <div ref={box} className="aspect-video w-full cursor-grab touch-none select-none active:cursor-grabbing" />
      {!ready && <div className="absolute inset-0 grid place-items-center text-sm text-sand-100/70">Duke ngarkuar turin virtual…</div>}
      {ready && hint && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-forest-950/70 px-4 py-2 text-sm text-sand-50 backdrop-blur">
            <Hand size={16} /> Tërhiqe për të parë 360° përreth
          </span>
        </div>
      )}
      <button
        onClick={() => (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen())}
        aria-label="Ekran i plotë"
        className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-forest-950/60 text-sand-50 backdrop-blur hover:bg-forest-950/80"
      >
        <Expand size={18} />
      </button>
      {rooms.length > 0 && (
        <div className="absolute inset-x-0 bottom-0 flex gap-2 overflow-x-auto bg-gradient-to-t from-forest-950/80 to-transparent px-3 pb-3 pt-8">
          {rooms.map((r) => (
            <button
              key={r.n}
              onClick={() => goRef.current(r.n)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs backdrop-blur transition ${
                active === r.n ? "bg-sand-50 text-forest-950" : "bg-white/15 text-sand-50 hover:bg-white/25"
              }`}
            >
              <span className="font-semibold">{r.n}</span> {r.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
