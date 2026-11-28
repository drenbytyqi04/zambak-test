"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// Modeli 3D i banesës: muret e nxjerra nga planimetria (metra) mbi teksturën e planimetrisë.
type Ring = [number, number][];
type Model = { w: number; h: number; unit: Ring; walls: { outer: Ring; holes: Ring[] }[]; windows?: [[number, number], [number, number]][] };

const WALL_H = 1.5;
const SILL_H = 0.7;

export function Unit3D({ src, floor, onMissing }: { src: string; floor: string; onMissing?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = box.current!;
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
    controls.minDistance = 6;
    controls.maxDistance = 45;

    scene.add(new THREE.HemisphereLight(0xfffaf0, 0x8a8170, 1.6));
    const sun = new THREE.DirectionalLight(0xfff1dc, 2.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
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
        const group = new THREE.Group();

        // Dyshemeja me planimetrinë
        const tex = new THREE.TextureLoader().load(floor, () => setReady(true));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(m.w, m.h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
        ground.rotation.x = -Math.PI / 2;
        ground.position.set(m.w / 2, 0, m.h / 2);
        ground.receiveShadow = true;
        group.add(ground);

        // Muret: plan (x, y) → bota (x, lartësia, y)
        const toShape = (ring: Ring) => new THREE.Shape(ring.map(([x, y]) => new THREE.Vector2(x, -y)));
        const wallMat = [
          new THREE.MeshStandardMaterial({ color: 0x33473a, roughness: 0.8 }), // prerja sipër
          new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.9 }), // anët
        ];
        const extrude = (shape: THREE.Shape, depth: number, base = 0) => {
          const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
          g.rotateX(-Math.PI / 2);
          g.translate(0, base, 0);
          const mesh = new THREE.Mesh(g, wallMat);
          mesh.castShadow = mesh.receiveShadow = true;
          return mesh;
        };
        for (const wpoly of m.walls) {
          const s = toShape(wpoly.outer);
          s.holes = wpoly.holes.map((h) => new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, -y))));
          group.add(extrude(s, WALL_H));
        }

        // Dritaret: hapjet në perimetër (dyert e ngushta mbeten të hapura)
        const glass = new THREE.MeshPhysicalMaterial({ color: 0xbfd6dc, transparent: true, opacity: 0.28, roughness: 0.05 });
        for (const [[ax, ay], [bx, by]] of m.windows ?? []) {
          const len = Math.hypot(bx - ax, by - ay);
          if (len < 0.3) continue;
          const ang = Math.atan2(by - ay, bx - ax);
          const sill = new THREE.Mesh(new THREE.BoxGeometry(len, SILL_H, 0.16), wallMat[1]);
          sill.position.set((ax + bx) / 2, SILL_H / 2, (ay + by) / 2);
          sill.rotation.y = -ang;
          sill.castShadow = sill.receiveShadow = true;
          const pane = new THREE.Mesh(new THREE.BoxGeometry(len, WALL_H - SILL_H, 0.03), glass);
          pane.position.set((ax + bx) / 2, SILL_H + (WALL_H - SILL_H) / 2, (ay + by) / 2);
          pane.rotation.y = -ang;
          group.add(sill, pane);
        }

        group.position.set(-m.w / 2, 0, -m.h / 2);
        scene.add(group);
        const span = Math.max(m.w, m.h);
        // Distanca që modeli i plotë të futet në pamje (fov 35°), me pak hapësirë rreth tij
        const dist = (span / (2 * Math.tan((camera.fov * Math.PI) / 360))) * 1.05 * Math.max(1, 1.25 / camera.aspect);
        camera.position.copy(new THREE.Vector3(0.12, 0.8, 0.68).normalize().multiplyScalar(dist));
        controls.target.set(0, 0, 0);
        sun.position.set(-span * 0.6, span * 1.2, span * 0.4);
        const sc = sun.shadow.camera as THREE.OrthographicCamera;
        sc.left = sc.bottom = -span;
        sc.right = sc.top = span;
        sc.updateProjectionMatrix();
      })
      .catch(() => onMissing?.());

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
  }, [src, floor, onMissing]);

  return (
    <div className="relative">
      <div ref={box} className="aspect-[4/3] w-full cursor-grab overflow-hidden rounded-2xl bg-sand-50 active:cursor-grabbing" />
      {!ready && <div className="absolute inset-0 grid place-items-center text-sm text-ink/50">Duke ngarkuar modelin 3D…</div>}
      <p className="mt-2 text-center text-xs text-ink/50">Tërhiqe për ta rrotulluar · rrota ose dy gishta për zoom</p>
    </div>
  );
}
