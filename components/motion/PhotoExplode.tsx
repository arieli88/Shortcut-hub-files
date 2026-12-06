"use client";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotionTierState } from "./useMotionTier";

gsap.registerPlugin(ScrollTrigger);

export type ExplodeLayer = {
  id: string; label: string; src: string;
  x: number; y: number; w: number; h: number; cx: number; cy: number;
  explode: [number, number, number]; // dx, dy = fraction of photo width/height; dz = px toward the viewer
};
export type ExplodeManifest = { width: number; height: number; layers: ExplodeLayer[] }; // back to front

/**
 * Exploded view from a REAL photo: the layers cut by scripts/photo-explode.py sit exactly where they
 * were in the photo (so it first looks like the untouched picture), then fly apart in CSS 3D space
 * with shadows, callout lines and technical labels as you scroll.
 *
 * mode "pin": own full-screen section, pinned while it comes apart.
 * mode "background": fixed behind the page; the page scroll (or `track`) drives it.
 * static tier: one still, exploded frame. SSR/first paint: the assembled photo (good LCP).
 */
export function PhotoExplode({
  manifest,
  base,
  alt,
  mode = "pin",
  track,
  range = [0, 1],
  shift = 0,
  ink = "#1E2430",
  className = mode === "background" ? "pointer-events-none fixed inset-0 -z-10" : "h-screen w-full",
  background = "transparent",
  priority = false,
}: {
  manifest: ExplodeManifest;
  /** URL folder of the layer files, e.g. "/explode/camera" */
  base: string;
  alt: string;
  mode?: "pin" | "background";
  track?: string;
  range?: [number, number];
  /** desktop only: move the photo sideways, fraction of width (positive = left) */
  shift?: number;
  ink?: string;
  className?: string;
  background?: string;
  /** true when this is the first thing on the page (LCP) */
  priority?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const { tier, ready } = useMotionTierState();
  const { width: W, height: H, layers } = manifest;

  useEffect(() => {
    if (!ready) return;
    const el = wrap.current!, st = stage.current!;
    const imgs = [...st.querySelectorAll<HTMLImageElement>("img[data-layer]")];
    const labels = [...el.querySelectorAll<HTMLDivElement>("[data-label]")];
    const NS = "http://www.w3.org/2000/svg";
    const lines = layers.map(() => {
      const l = document.createElementNS(NS, "line");
      l.setAttribute("stroke", ink);
      l.setAttribute("stroke-width", "1");
      const d = document.createElementNS(NS, "circle");
      d.setAttribute("r", "2.5");
      d.setAttribute("fill", ink);
      svg.current!.append(l, d);
      return { l, d };
    });
    const state = { p: tier === "static" ? 1 : 0 };
    const ease = (x: number) => 1 - Math.pow(1 - x, 3);
    const n = layers.length;

    const apply = () => {
      const p = Math.min(1, Math.max(0, (state.p - range[0]) / (range[1] - range[0])));
      const sw = st.clientWidth, sh = st.clientHeight;
      // whole stage turns a little, so the parts separate in visible depth
      const small = el.clientWidth < 640;
      st.style.transform = `rotateY(${-10 * p}deg) rotateX(${6 * p}deg) scale(${1 - (small ? 0.12 : 0.3) * p})`;
      layers.forEach((L, i) => {
        const local = ease(Math.min(1, Math.max(0, (p - i * 0.03) / (1 - n * 0.03))));
        const [dx, dy, dz] = L.explode;
        const spin = (i % 2 ? 1 : -1) * 3 * local * (tier === "full" ? 1 : 0);
        imgs[i].style.transform = `translate3d(${dx * sw * local * (small ? 0.55 : 1)}px, ${dy * sh * local}px, ${dz * local}px) rotateZ(${spin}deg)`;
      });

      // callouts (screen space), fade in over the second half; split around the photo's center
      // phones: no labels (they would cover the parts); the page copy names them
      const a = small ? 0 : Math.min(1, Math.max(0, (p - 0.45) / 0.35));
      const box = el.getBoundingClientRect();
      const s = st.getBoundingClientRect();
      const cx0 = s.left + s.width / 2 - box.left;
      const w = box.width, gap = small ? 20 : 56, minGap = small ? 20 : 24, pad = 8;
      const pts = layers.map((L, i) => {
        const r = imgs[i].getBoundingClientRect();
        // anchor = the part's own centroid inside its (transformed) box
        const x = r.left - box.left + ((L.cx - L.x) / L.w) * r.width;
        const y = r.top - box.top + ((L.cy - L.y) / L.h) * r.height;
        const side = x > cx0 ? 1 : -1;
        const lw = labels[i].offsetWidth;
        const lx = side > 0 ? Math.min(Math.max(x + gap, s.right - box.left + gap * 0.3), w - lw - pad * 2) : Math.max(Math.min(x - gap, s.left - box.left - gap * 0.3), lw + pad * 2);
        return { i, x, y, ly: y, side, lx, lw };
      });
      for (const sd of [1, -1]) {
        let prev = -Infinity;
        pts.filter((q) => q.side === sd).sort((q1, q2) => q1.y - q2.y).forEach((q) => {
          q.ly = Math.max(q.y, prev + minGap);
          prev = q.ly;
        });
      }
      pts.forEach(({ i, x, y, ly, side, lx, lw }) => {
        const { l, d } = lines[i];
        l.setAttribute("x1", String(x)); l.setAttribute("y1", String(y));
        l.setAttribute("x2", String(lx)); l.setAttribute("y2", String(ly));
        l.setAttribute("opacity", String(a * 0.7));
        d.setAttribute("cx", String(x)); d.setAttribute("cy", String(y));
        d.setAttribute("opacity", String(a));
        labels[i].style.opacity = String(a);
        labels[i].style.transform = `translate(${side > 0 ? lx + pad : lx - pad - lw}px, ${ly - 10}px)`;
      });
    };

    const resize = () => {
      svg.current!.setAttribute("viewBox", `0 0 ${el.clientWidth} ${el.clientHeight}`);
      const off = shift && el.clientWidth >= 768 ? -shift * el.clientWidth : 0;
      // phones in background mode: lift the object into the top half; cards scroll through the bottom
      const lift = mode === "background" && el.clientWidth < 768 ? -0.17 * el.clientHeight : 0;
      st.parentElement!.style.transform = `translate(${off}px, ${lift}px)`;
      apply();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    let tween: gsap.core.Tween | undefined;
    if (tier !== "static") {
      tween = gsap.to(state, {
        p: 1,
        ease: "none",
        onUpdate: apply,
        scrollTrigger:
          mode === "background"
            ? { trigger: (track && document.querySelector(track)) || document.documentElement, start: "top top", end: "bottom bottom", scrub: tier === "full" ? 1 : true }
            : { trigger: el, start: "top top", end: "+=200%", scrub: tier === "full" ? 1 : true, pin: true },
      });
      if (mode === "pin") {
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      }
    }
    return () => {
      ro.disconnect();
      tween?.scrollTrigger?.kill();
      tween?.kill();
      lines.forEach(({ l, d }) => { l.remove(); d.remove(); });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, tier, manifest, mode, track, range.join(), shift, ink]);

  return (
    <div ref={wrap} role="img" aria-label={alt} className={`${mode === "pin" ? "relative " : ""}overflow-hidden [--pe-w:94vw] sm:[--pe-w:78vw] ${className}`} style={{ background }}>
      {/* stage: the photo's aspect ratio, as large as fits; perspective gives the parts real depth */}
      <div className="absolute inset-0 grid place-items-center" style={{ perspective: "1600px" }}>
        <div
          ref={stage}
          className="relative will-change-transform"
          style={{ width: `min(var(--pe-w, 78vw), ${(78 * W) / H}vh)`, aspectRatio: `${W} / ${H}`, transformStyle: "preserve-3d" }}
        >
          {layers.map((L, i) => (
            <img
              key={L.id}
              data-layer
              src={`${base}/${L.src}`}
              alt=""
              draggable={false}
              decoding="async"
              fetchPriority={priority && i === 0 ? "high" : undefined}
              className="absolute block max-w-none select-none"
              style={{
                left: `${(L.x / W) * 100}%`,
                top: `${(L.y / H) * 100}%`,
                width: `${(L.w / W) * 100}%`,
                filter: i && tier === "full" ? "drop-shadow(0 18px 22px rgba(15,18,24,.28))" : undefined,
                willChange: "transform",
              }}
            />
          ))}
        </div>
      </div>
      <svg ref={svg} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
      {layers.map((L) => (
        <div
          key={L.id}
          data-label
          dir="ltr"
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[.08em] opacity-0 shadow-sm backdrop-blur sm:text-xs"
          style={{ color: ink }}
        >
          {L.label}
        </div>
      ))}
    </div>
  );
}
