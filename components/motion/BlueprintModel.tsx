"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type * as THREE_NS from "three";
import { useMotionTierState } from "./useMotionTier";

gsap.registerPlugin(ScrollTrigger);

type Three = typeof THREE_NS;

/** Dashed outline of a geometry, in blueprint style. Helper for `build`. */
export function blueprintLines(THREE: Three, geo: THREE_NS.BufferGeometry, color: string, dashed = false) {
  const edges = new THREE.EdgesGeometry(geo, 1);
  geo.dispose();
  const mat = dashed
    ? new THREE.LineDashedMaterial({ color, dashSize: 0.08, gapSize: 0.06, transparent: true, opacity: 0.75 })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 });
  const line = new THREE.LineSegments(edges, mat);
  if (dashed) line.computeLineDistances();
  return line;
}

/**
 * Architectural blueprint: a 3D line model on a blueprint grid. On load the stages
 * (direct children of what `build` returns, bottom to top) rise one after another like a
 * construction sequence; then it turns slowly and scroll turns it further.
 * Tiers: reduced = build-up without idle rotation; static = still, fully built frame.
 * `children` sit on top (titles, dimensions). three.js loads dynamically.
 */
export function BlueprintModel({
  build,
  alt,
  className = "h-[70vh] w-full",
  paper = "#0F3D7A",
  grid = "rgba(207,232,255,.12)",
  spin = 24,
  children,
}: {
  build: (THREE: Three) => THREE_NS.Object3D;
  alt: string;
  className?: string;
  paper?: string;
  grid?: string;
  /** seconds per idle turn (lower = faster) */
  spin?: number;
  children?: ReactNode;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { tier, ready } = useMotionTierState();

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    let cleanup = () => {};
    (async () => {
      const THREE = await import("three");
      if (!alive) return;
      const el = wrap.current!;
      let renderer: THREE_NS.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas.current!, antialias: true, alpha: true });
      } catch {
        return; // CSS grid stays as the fallback
      }
      renderer.setPixelRatio(Math.min(devicePixelRatio, tier === "full" ? 2 : 1.25));
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      const root = build(THREE);
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      root.position.y = -box.min.y - size.y / 2; // center vertically
      const pivot = new THREE.Group();
      pivot.add(root);
      scene.add(pivot);
      const stages = root.children;
      const radius = size.length() * 1.15;

      let w = 0, h = 0;
      const render = () => renderer.render(scene, camera);
      const resize = () => {
        w = el.clientWidth; h = el.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.position.set(radius * 0.9, radius * 0.55, radius * 0.9);
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        render();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(el);

      const ctx = gsap.context(() => {
        pivot.rotation.y = -0.6;
        if (tier === "static") return render();
        // construction sequence: each stage grows up from the ground
        stages.forEach((s) => s.scale.set(1, 0.0001, 1));
        gsap.to(stages.map((s) => s.scale), { y: 1, duration: 0.7, ease: "power3.out", stagger: 0.12, onUpdate: render });
        if (tier === "full") gsap.to(pivot.rotation, { y: "+=" + Math.PI * 2, duration: spin, ease: "none", repeat: -1, onUpdate: render });
        gsap.to(root.rotation, {
          y: Math.PI * 1.2,
          ease: "none",
          onUpdate: render,
          scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true },
        });
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      });

      // pause the idle loop offscreen
      const io = new IntersectionObserver(([e]) => gsap.getTweensOf(pivot.rotation).forEach((t) => (e.isIntersecting ? t.resume() : t.pause())));
      io.observe(el);

      cleanup = () => {
        ctx.revert();
        io.disconnect();
        ro.disconnect();
        scene.traverse((o) => {
          const m = o as THREE_NS.Mesh;
          m.geometry?.dispose();
          (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach((mt) => mt.dispose());
        });
        renderer.dispose();
      };
    })();
    return () => {
      alive = false;
      cleanup();
    };
  }, [tier, ready, build, spin]);

  return (
    <div
      ref={wrap}
      role="img"
      aria-label={alt}
      className={`relative overflow-hidden ${className}`}
      style={{
        background: paper,
        backgroundImage: `linear-gradient(${grid} 1px,transparent 1px),linear-gradient(90deg,${grid} 1px,transparent 1px)`,
        backgroundSize: "28px 28px",
      }}
    >
      <canvas ref={canvas} aria-hidden className="absolute inset-0 block h-full w-full" />
      {children && <div className="pointer-events-none absolute inset-0">{children}</div>}
    </div>
  );
}
