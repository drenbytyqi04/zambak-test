"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildUnit, type Model, type Room } from "@/lib/unitScene";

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
        const group = buildUnit(m, floor, { anisotropy: renderer.capabilities.getMaxAnisotropy(), onLoad: () => setReady(true) });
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
