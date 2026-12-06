"use client";
import type * as THREE_NS from "three";
import { ExplodedView, type PartMeta } from "@/components/motion/ExplodedView";

type Three = typeof THREE_NS;

/** A round smartwatch from primitives. Each child is one part: label + explode vector. */
function buildWatch(THREE: Three) {
  const root = new THREE.Group();
  const std = (color: string, o: Partial<THREE_NS.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.3, ...o });
  const cyl = (r: number, h: number, m: THREE_NS.Material, seg = 64) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  const part = (label: string, explode: PartMeta["explode"], y: number, ...meshes: THREE_NS.Object3D[]) => {
    const g = new THREE.Group();
    meshes.forEach((m) => g.add(m));
    g.position.y = y;
    g.userData = { label, explode } satisfies PartMeta;
    root.add(g);
    return g;
  };

  part("Sapphire crystal", [0, 2.7, 0], 0.25, cyl(1.0, 0.05, std("#cfe8ff", { transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0 })));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.025, 12, 64), std("#3DFFB2", { emissive: "#3DFFB2", emissiveIntensity: 0.6 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.03;
  part("AMOLED display", [0, 1.95, 0], 0.19, cyl(0.96, 0.05, std("#0b0d12", { roughness: 0.2, emissive: "#0a2a22", emissiveIntensity: 0.6 })), ring);
  part("Aluminium case", [0, 0.9, 0], 0, cyl(1.08, 0.38, std("#c9ced6", { metalness: 0.55, roughness: 0.3 })));
  const crown = cyl(0.12, 0.22, std("#aab0ba", { metalness: 0.6, roughness: 0.25 }), 24);
  crown.rotation.z = Math.PI / 2;
  part("Digital crown", [1.5, 0.9, 0], 0.05, crown).position.x = 1.15;
  const band = (z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.09, 1.5), std("#2a2f3a", { roughness: 0.8, metalness: 0 }));
    m.position.z = z;
    return m;
  };
  part("Band · top", [0, 0.9, -1.3], 0, band(-1.8));
  part("Band · bottom", [0, 0.9, 1.3], 0, band(1.8));
  const motor = cyl(0.16, 0.1, std("#8a929e", { metalness: 0.5 }), 24);
  motor.position.x = 0.62;
  part("Haptic engine", [1.7, -0.55, 0.4], -0.02, motor);
  part("Li-ion battery", [0, -0.6, 0], -0.03, cyl(0.62, 0.12, std("#3b4250", { roughness: 0.6 })));
  const pcb = cyl(0.86, 0.03, std("#1f6f43", { roughness: 0.7 }));
  const chips = [[-0.3, 0.2, 0.32], [0.25, -0.2, 0.22], [0.1, 0.35, 0.14]].map(([x, z, s]) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(s, 0.04, s), std("#11151c", { roughness: 0.4 }));
    c.position.set(x, 0.035, z);
    return c;
  });
  part("Logic board (SoC)", [0, -1.35, 0], -0.12, pcb, ...chips);
  const lens = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 12, 48), std("#3DFFB2", { emissive: "#1a7a5a", emissiveIntensity: 0.5 }));
  lens.rotation.x = Math.PI / 2;
  lens.position.y = -0.05;
  part("Optical heart-rate sensor", [0, -2.1, 0], -0.24, cyl(0.92, 0.08, std("#161a22", { roughness: 0.15 })), lens);
  const screws = [0, 1, 2, 3].map((i) => {
    const s = cyl(0.04, 0.09, std("#d6dae0", { metalness: 0.8, roughness: 0.2 }), 12);
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    s.position.set(Math.cos(a) * 0.78, 0, Math.sin(a) * 0.78);
    return s;
  });
  part("Case screws ×4", [0, -2.75, 0], -0.3, ...screws);
  return root;
}

export function WatchExploded() {
  return (
    <ExplodedView
      build={buildWatch}
      alt="שעון חכם TEMPO שמתפרק לחלקיו: זכוכית, מסך, מארז, כתר, רצועות, מנוע רטט, סוללה, לוח אם, חיישן דופק וברגים"
      ink="#1E2430"
      background="radial-gradient(ellipse at 50% 40%, #FFFFFF, #E4E7EC 70%)"
      poster={<p className="grid h-full place-items-center text-xl">TEMPO · 11 חלקים</p>}
    />
  );
}
