"use client";
import type * as THREE_NS from "three";
import { BlueprintModel, blueprintLines } from "@/components/motion/BlueprintModel";

type Three = typeof THREE_NS;
const INK = "#CFE8FF";

/** Six-storey building with a stepped top floor. Children = construction stages, bottom to top. */
function buildBuilding(THREE: Three) {
  const root = new THREE.Group();
  const stage = (y: number, ...objs: THREE_NS.Object3D[]) => {
    const g = new THREE.Group();
    g.position.y = y;
    objs.forEach((o) => g.add(o));
    root.add(g);
  };
  const box = (w: number, h: number, d: number, x = 0, z = 0, dashed = false) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.translate(x, h / 2, z); // base on the stage floor, so stages grow upward
    return blueprintLines(THREE, geo, INK, dashed);
  };

  // footprint + site boundary (dashed)
  stage(0, box(3.4, 0.02, 2.4), box(4.6, 0.001, 3.4, 0, 0, true));
  const H = 0.55;
  for (let i = 0; i < 5; i++) {
    const objs = [box(3.2, 0.06, 2.2), box(3.0, H - 0.06, 2.0, 0, 0, true)];
    // columns
    for (const [x, z] of [[-1.45, -0.95], [1.45, -0.95], [-1.45, 0.95], [1.45, 0.95], [0, -0.95], [0, 0.95]])
      objs.push(box(0.08, H, 0.08, x, z));
    stage(i * H, ...objs);
  }
  // stepped penthouse + roof slab
  stage(5 * H, box(3.2, 0.06, 2.2), box(1.8, H - 0.06, 1.6, -0.6, 0, true), box(0.08, H, 0.08, 0.3, -0.8), box(0.08, H, 0.08, 0.3, 0.8));
  stage(6 * H, box(2.0, 0.06, 1.8, -0.6, 0));
  return root;
}

export function BuildingBlueprint() {
  return (
    <BlueprintModel build={buildBuilding} alt="שרטוט תלת-ממדי של בניין בן שש קומות" className="w-full" spin={9}>
      <span className="absolute bottom-4 start-4 font-mono text-xs tracking-widest text-[#CFE8FF]/80" dir="ltr">
        SECTION A-A · 1:200 · REV.03
      </span>
      <span className="absolute end-4 top-4 font-mono text-xs tracking-widest text-[#CFE8FF]/80" dir="ltr">
        STUDIO KAV / RESIDENTIAL 06
      </span>
    </BlueprintModel>
  );
}
