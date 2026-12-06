"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type * as THREE_NS from "three";
import { useMotionTierState } from "./useMotionTier";

gsap.registerPlugin(ScrollTrigger);

type Three = typeof THREE_NS;
export type PartMeta = { label: string; explode: [number, number, number] };

/**
 * Exploded-view teardown driven by scroll: the whole object, then its parts float apart
 * with thin callout lines and labels (engineering-infographic style).
 *
 * Parts come from either:
 *  - `build(THREE)`: returns a Group whose direct children are parts; set `child.userData = { label, explode: [x,y,z] }`.
 *  - `modelUrl`: a GLB; each top-level child is a part, label = its name, explode = away from the model center.
 *
 * Modes:
 *  - "pin" (default): its own full-screen section, pinned while it comes apart.
 *  - "background": fixed behind the whole page; the page scroll (or the `track` element) drives it,
 *    content scrolls over it. `range` = which part of that scroll does the explode, `shift` moves
 *    the object sideways on desktop (e.g. 0.2 = left) to leave room for text.
 *
 * Tiers: full/reduced = scrubbed (reduced: lower DPR, no auto-rotate).
 * static = one still frame of the fully exploded state (no motion). No WebGL = `poster`.
 * three.js is imported dynamically, so it only loads on pages that use this.
 */
export function ExplodedView({
  mode = "pin",
  track,
  range = [0, 1],
  distance = [7.5, 12],
  shift = 0,
  build,
  modelUrl,
  poster,
  alt,
  className = mode === "background" ? "pointer-events-none fixed inset-0 -z-10" : "h-screen w-full",
  background = "#EEF0F3",
  ink = "#1E2430",
}: {
  mode?: "pin" | "background";
  /** background mode: CSS selector of the element whose scroll drives it (default: the whole page) */
  track?: string;
  /** part of the scroll progress over which it explodes, e.g. [0.1, 0.7] */
  range?: [number, number];
  /** camera distance assembled → exploded (bigger objects need more) */
  distance?: [number, number];
  /** desktop only: move the object sideways, fraction of width (positive = left) */
  shift?: number;
  build?: (THREE: Three) => THREE_NS.Object3D;
  modelUrl?: string;
  poster?: ReactNode;
  /** what the object is, for screen readers (the canvas itself is decorative) */
  alt: string;
  className?: string;
  background?: string;
  ink?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const labelsBox = useRef<HTMLDivElement>(null);
  const { tier, ready } = useMotionTierState();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!ready) return; // don't render a "static" frame that is about to become animated
    let alive = true;
    let cleanup = () => {};
    let io: IntersectionObserver | undefined;
    (async () => {
      const el = wrap.current!, cv = canvas.current!;
      // Load three.js only when the scene is about a screen away: keeps it off the page-load main thread (TBT).
      await new Promise<void>((res) => {
        io = new IntersectionObserver(([e]) => e.isIntersecting && (io!.disconnect(), res()), { rootMargin: "50% 0px" });
        io.observe(el);
      });
      if (!alive) return;
      const THREE = await import("three");
      if (!alive) return;
      let renderer: THREE_NS.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch {
        return setFailed(true);
      }
      renderer.setPixelRatio(Math.min(devicePixelRatio, tier === "full" ? 2 : 1.25));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8a93a3, 1.6));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(4, 8, 6);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xbfd4ff, 1.0);
      rim.position.set(-6, 2, -4);
      scene.add(rim);

      // load parts
      let root: THREE_NS.Object3D;
      if (modelUrl) {
        const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
        const gltf = await new GLTFLoader().loadAsync(modelUrl);
        root = gltf.scene;
        const center = new THREE.Box3().setFromObject(root).getCenter(new THREE.Vector3());
        root.children.forEach((c) => {
          const dir = new THREE.Box3().setFromObject(c).getCenter(new THREE.Vector3()).sub(center);
          if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0);
          dir.normalize().multiplyScalar(1.5);
          c.userData = { label: c.name || "Part", explode: [dir.x, dir.y, dir.z] } satisfies PartMeta;
        });
      } else if (build) root = build(THREE);
      else return setFailed(true);
      if (!alive) return;
      scene.add(root);

      const parts = root.children.map((obj) => ({
        obj,
        base: obj.position.clone(),
        meta: obj.userData as PartMeta,
      }));

      // callouts: one SVG line + one HTML label per part
      const NS = "http://www.w3.org/2000/svg";
      const lines = parts.map(() => {
        const l = document.createElementNS(NS, "line");
        l.setAttribute("stroke", ink);
        l.setAttribute("stroke-width", "1");
        svg.current!.appendChild(l);
        const dot = document.createElementNS(NS, "circle");
        dot.setAttribute("r", "2.5");
        dot.setAttribute("fill", ink);
        svg.current!.appendChild(dot);
        return { l, dot };
      });
      const labels = parts.map((p) => {
        const d = document.createElement("div");
        d.textContent = p.meta.label;
        d.dir = "ltr";
        d.style.cssText = `position:absolute;left:0;top:0;font:500 ${innerWidth < 640 ? 10 : 12}px/1.2 ui-sans-serif,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:${ink};white-space:nowrap;opacity:0;will-change:transform`;
        labelsBox.current!.appendChild(d);
        return d;
      });

      const state = { p: tier === "static" ? 1 : 0 };
      let w = 0, h = 0;
      const v = new THREE.Vector3();
      const ease = (x: number) => 1 - Math.pow(1 - x, 3);
      const n = parts.length;

      const render = () => {
        const p = Math.min(1, Math.max(0, (state.p - range[0]) / (range[1] - range[0])));
        parts.forEach((pt, i) => {
          // stagger: each part starts a little later
          const local = ease(Math.min(1, Math.max(0, (p - i * 0.035) / (1 - n * 0.035))));
          const [ex, ey, ez] = pt.meta.explode;
          pt.obj.position.set(pt.base.x + ex * local, pt.base.y + ey * local, pt.base.z + ez * local);
        });
        root.rotation.y = -0.55 + p * 0.5;
        root.rotation.x = 0.05 + p * 0.12;
        // portrait screens: pull back so the widest exploded parts still fit
        const fit = Math.max(1, 1 / (camera.aspect * 1.25));
        const dist = (distance[0] + p * (distance[1] - distance[0])) * fit;
        camera.position.set(dist * 0.62, dist * 0.42, dist * 0.66);
        camera.lookAt(0, 0, 0);
        camera.updateMatrixWorld();
        renderer.render(scene, camera);

        // callouts follow the parts; fade in during the second half
        const a = Math.min(1, Math.max(0, (p - 0.45) / 0.35));
        const pad = 8, gap = w < 640 ? 24 : 70, minGap = w < 640 ? 15 : 18;
        // split labels left/right around the object's own center (it may be shifted), not the screen center
        root.getWorldPosition(v).project(camera);
        const cx = (v.x * 0.5 + 0.5) * w;
        const pts = parts.map((pt, i) => {
          pt.obj.getWorldPosition(v).project(camera);
          const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
          const side = x > cx ? 1 : -1;
          const lw = labels[i].offsetWidth;
          // keep the label inside the frame: clamp the line end so line + label fit
          const lx = side > 0
            ? Math.min(Math.max(x + gap, w * 0.72), w - lw - pad * 2)
            : Math.max(Math.min(x - gap, w * 0.28), lw + pad * 2);
          return { i, x, y, ly: y, side, lx, lw };
        });
        // no overlapping labels: per side, top to bottom, push each one below the previous
        for (const s of [1, -1]) {
          let prev = -Infinity;
          pts.filter((q) => q.side === s).sort((q1, q2) => q1.y - q2.y).forEach((q) => {
            q.ly = Math.max(q.y, prev + minGap);
            prev = q.ly;
          });
        }
        pts.forEach(({ i, x, y, ly, side, lx, lw }) => {
          const { l, dot } = lines[i];
          l.setAttribute("x1", String(x)); l.setAttribute("y1", String(y));
          l.setAttribute("x2", String(lx)); l.setAttribute("y2", String(ly));
          l.setAttribute("opacity", String(a * 0.7));
          dot.setAttribute("cx", String(x)); dot.setAttribute("cy", String(y));
          dot.setAttribute("opacity", String(a));
          const lab = labels[i];
          lab.style.opacity = String(a);
          lab.style.transform = `translate(${side > 0 ? lx + pad : lx - pad - lw}px, ${ly - 7}px)`;
        });
      };

      const resize = () => {
        w = el.clientWidth; h = el.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.fov = w < 640 ? 42 : 32; // phones: wider lens so the exploded stack fits
        if (shift && w >= 768) camera.setViewOffset(w, h, shift * w, 0, w, h);
        // phones in background mode: raise the object into the top half; content cards scroll through the bottom
        else if (mode === "background" && w < 768) camera.setViewOffset(w, h, 0, 0.17 * h, w, h);
        else camera.clearViewOffset();
        camera.updateProjectionMatrix();
        svg.current!.setAttribute("viewBox", `0 0 ${w} ${h}`);
        render();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(el);

      let tween: gsap.core.Tween | undefined;
      if (tier !== "static") {
        tween = gsap.to(state, {
          p: 1,
          ease: "none",
          onUpdate: render,
          scrollTrigger:
            mode === "background"
              ? { trigger: (track && document.querySelector(track)) || document.documentElement, start: "top top", end: "bottom bottom", scrub: tier === "full" ? 1 : true }
              : { trigger: el, start: "top top", end: "+=220%", scrub: tier === "full" ? 1 : true, pin: true },
        });
        if (mode === "pin") {
          // pin created after an async import: re-measure triggers in page order
          ScrollTrigger.sort();
          ScrollTrigger.refresh();
        }
      }

      cleanup = () => {
        ro.disconnect();
        tween?.scrollTrigger?.kill();
        tween?.kill();
        lines.forEach(({ l, dot }) => { l.remove(); dot.remove(); });
        labels.forEach((d) => d.remove());
        scene.traverse((o) => {
          const m = o as THREE_NS.Mesh;
          m.geometry?.dispose();
          (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach((mt) => mt.dispose());
        });
        renderer.dispose();
      };
    })().catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      io?.disconnect();
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tier, ready, build, modelUrl, ink, mode, track, range.join(), distance.join(), shift]);

  if (failed) return <div className={className}>{poster}</div>;
  return (
    <div ref={wrap} role="img" aria-label={alt} className={`${mode === "pin" ? "relative " : ""}overflow-hidden ${className}`} style={{ background }}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 block h-full w-full" />
      <svg ref={svg} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
      <div ref={labelsBox} aria-hidden className="pointer-events-none absolute inset-0" />
    </div>
  );
}
