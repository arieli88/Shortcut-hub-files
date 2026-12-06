"use client";
import type * as THREE_NS from "three";
import { ExplodedView, type PartMeta } from "@/components/motion/ExplodedView";

type Three = typeof THREE_NS;

/**
 * A DSLR from primitives. Lens axis = +z (front), so lens parts explode forward;
 * body internals leave through the back on a rising diagonal (so the body never hides them);
 * top housing + prism go up, battery and card go down.
 */
function buildCamera(THREE: Three) {
  const root = new THREE.Group();
  const M = (color: string, o: Partial<THREE_NS.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2, ...o });
  const black = M("#1b1d22", { roughness: 0.65 });
  const rubber = M("#111214", { roughness: 0.95 });
  const metal = M("#c9ced6", { metalness: 0.7, roughness: 0.28 });
  const glass = M("#a9c8ff", { transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0 });

  const box = (w: number, h: number, d: number, m: THREE_NS.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    return o;
  };
  // cylinder along the lens axis (z)
  const ring = (r: number, len: number, m: THREE_NS.Material, z: number, seg = 64) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m);
    o.rotation.x = Math.PI / 2;
    o.position.z = z;
    return o;
  };
  const part = (label: string, explode: PartMeta["explode"], ...objs: THREE_NS.Object3D[]) => {
    const g = new THREE.Group();
    objs.forEach((o) => g.add(o));
    g.userData = { label, explode } satisfies PartMeta;
    root.add(g);
  };

  // body
  part("Body shell · magnesium alloy", [0, 0, -0.3], box(3.0, 2.0, 1.0, black), box(0.75, 2.0, 1.5, rubber, -1.25, 0, 0.25));
  const mount = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.06, 16, 64), metal);
  mount.position.z = 0.53;
  part("Lens mount (bayonet)", [0, 0, 0.7], mount);

  // lens, front to back along +z
  part("Lens barrel", [0, 0, 1.7], ring(0.7, 1.6, black, 1.3));
  part("Zoom ring", [0, 0, 2.5], ring(0.78, 0.42, rubber, 1.05));
  part("Focus ring", [0, 0, 3.2], ring(0.78, 0.3, rubber, 1.75));
  part("Front lens element", [0, 0, 4.0], ring(0.6, 0.07, glass, 2.12));

  // internals out the back, rising
  const mirror = box(1.1, 0.02, 0.9, M("#e6ecf2", { metalness: 0.9, roughness: 0.08 }), 0, 0.1, 0.12);
  mirror.rotation.x = -Math.PI / 4;
  part("Reflex mirror", [0, 0.9, -1.3], mirror);
  part("Focal-plane shutter", [0, 1.3, -2.0], box(1.2, 0.9, 0.05, M("#3a3f48", { metalness: 0.5 }), 0, 0, -0.1));
  part("CMOS image sensor", [0, 1.7, -2.7], box(1.0, 0.7, 0.05, M("#2b4a7a", { emissive: "#3b2a6a", emissiveIntensity: 0.5, roughness: 0.2 }), 0, 0, -0.25));
  const chips = [[-0.5, 0.2, 0.36], [0.4, -0.25, 0.28], [0.65, 0.35, 0.18]].map(([x, y, s]) => box(s, s, 0.05, M("#11151c"), x, y, -0.35));
  part("Main board · image processor", [0, 2.1, -3.4], box(2.4, 1.6, 0.04, M("#1f6f43", { roughness: 0.7 }), 0, 0, -0.38), ...chips);
  part("Rear LCD", [0, 2.5, -4.1], box(2.2, 1.5, 0.06, M("#07080b", { roughness: 0.15, emissive: "#0b1a2a", emissiveIntensity: 0.6 }), 0, 0, -0.53));

  // top: housing covers the prism when assembled
  const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.0, 3), glass);
  prism.rotation.set(0, 0, Math.PI / 2);
  prism.position.y = 1.15;
  part("Pentaprism", [0, 1.9, 0.6], prism);
  part("Top plate · hot shoe", [0, 3.0, 0.9], box(1.6, 0.5, 1.1, black, 0, 1.25, 0), box(0.6, 0.06, 0.5, metal, 0, 1.53, 0));
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 48), metal);
  dial.position.set(1.05, 1.09, 0);
  part("Mode dial", [1.2, 2.5, 0.5], dial);
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 24), metal);
  btn.position.set(-1.25, 1.05, 0.55);
  part("Shutter release", [-1.2, 2.3, 0.8], btn);

  // bottom: power and storage, from inside the grip
  part("Li-ion battery", [0, -2.3, 0.3], box(0.55, 1.3, 0.9, M("#2b2f36"), -1.25, -0.25, 0.25));
  part("SD card", [-0.9, -1.7, 1.0], box(0.6, 0.04, 0.45, M("#1c4fd6"), -0.9, -0.6, 0.3));
  return root;
}

export function CameraBackdrop() {
  return (
    <ExplodedView
      mode="background"
      build={buildCamera}
      range={[0.08, 0.72]}
      distance={[13, 23]}
      shift={0.12}
      alt="מצלמת DSLR שמתפרקת לחלקיה בזמן הגלילה: עדשה, כספית, מראה, תריס, חיישן, לוח אם, מסך, פנטפריזמה, סוללה וכרטיס זיכרון"
      background="radial-gradient(ellipse at 40% 45%, #FFFFFF, #DDE1E7 75%)"
      ink="#1E2430"
    />
  );
}
