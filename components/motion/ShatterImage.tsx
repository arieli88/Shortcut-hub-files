"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Delaunator from "delaunator";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotionTier } from "./useMotionTier";

gsap.registerPlugin(ScrollTrigger);

type Shard = { pts: number[]; cx: number; cy: number; dx: number; dy: number; rot: number };
type Sprite = { bmp: HTMLCanvasElement; x: number; y: number; w: number; h: number; s: Shard };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Delaunay shards biased toward the impact point (ix, iy). */
export function makeShards(w: number, h: number, n: number, ix: number, iy: number): Shard[] {
  const pts: number[] = [0, 0, w, 0, 0, h, w, h];
  for (let i = 1; i < 6; i++) pts.push((w * i) / 6, 0, (w * i) / 6, h, 0, (h * i) / 6, w, (h * i) / 6);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.pow(Math.random(), 1.6) * Math.max(w, h);
    pts.push(clamp(ix + Math.cos(a) * r, 0, w), clamp(iy + Math.sin(a) * r, 0, h));
  }
  const tri = new Delaunator(pts).triangles;
  const out: Shard[] = [];
  for (let t = 0; t < tri.length; t += 3) {
    const p = [tri[t], tri[t + 1], tri[t + 2]].flatMap((i) => [pts[2 * i], pts[2 * i + 1]]);
    const cx = (p[0] + p[2] + p[4]) / 3;
    const cy = (p[1] + p[3] + p[5]) / 3;
    const vx = cx - ix, vy = cy - iy;
    const len = Math.hypot(vx, vy) || 1;
    const force = (0.6 + Math.random()) * Math.max(w, h) * 0.6;
    out.push({ pts: p, cx, cy, dx: (vx / len) * force, dy: (vy / len) * force, rot: (Math.random() - 0.5) * Math.PI });
  }
  return out;
}

/**
 * An image that shatters into glass-like shards.
 * trigger "scroll": pinned, scrubbed by scroll. "click": shatters on click. "load": shatters after 600ms.
 * children: what is revealed underneath as the shards fly away (otherwise the section ends empty).
 * The real <img> is always in the DOM (SEO, a11y, static tier); the canvas is decorative.
 */
export function ShatterImage({
  src,
  alt,
  trigger = "scroll",
  pieces = 90,
  className = "h-screen w-full",
  edge,
  priority = false,
  srcSet,
  sizes,
  children,
}: {
  src: string;
  alt: string;
  trigger?: "scroll" | "click" | "load";
  pieces?: number;
  className?: string;
  /** rim color on each shard, e.g. "rgba(201,169,110,.8)" for gold */
  edge?: string;
  /** true when this is the LCP image (usually the hero) */
  priority?: boolean;
  /** responsive sources, e.g. from next/image getImageProps(); the canvas uses whichever the browser picked */
  srcSet?: string;
  sizes?: string;
  children?: ReactNode;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tier = useMotionTier();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (tier === "static") return;
    const el = wrap.current!, cv = canvas.current!, ctx = cv.getContext("2d")!;
    // Draw from the <img> already in the DOM: one download, and it honours srcSet/sizes.
    const img = el.querySelector("img")!;
    const state = { p: 0 };
    let sprites: Sprite[] = [], shards: Shard[] = [], w = 0, h = 0, dpr = 1, crop = [0, 0, 0, 0], alive = true;

    // Pre-render every shard once into its own small bitmap; frames then only transform + blit.
    const layout = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      dpr = Math.min(devicePixelRatio, tier === "full" ? 2 : 1.5);
      cv.width = w * dpr;
      cv.height = h * dpr;
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight); // object-fit: cover
      const sw = w / s, sh = h / s;
      crop = [(img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh];
      sprites = [];
      shards = makeShards(w, h, tier === "full" ? pieces : Math.round(pieces / 3), w / 2, h * 0.45);
      draw(); // p=0 draws the whole image; sprites are only needed once it moves
      const build = () => alive && !sprites.length && buildSprites();
      // off the load critical path (TBT); the timeout keeps it from stalling when the tab isn't rendering
      if ("requestIdleCallback" in window) requestIdleCallback(build, { timeout: 2000 });
      else setTimeout(build, 200);
    };

    const buildSprites = () => {
      const sc = crop[2] / w; // dest px -> source px
      sprites = shards.map((sh) => {
        const xs = [sh.pts[0], sh.pts[2], sh.pts[4]], ys = [sh.pts[1], sh.pts[3], sh.pts[5]];
        const x = Math.floor(Math.min(...xs)), y = Math.floor(Math.min(...ys));
        const bw = Math.ceil(Math.max(...xs)) - x + 1, bh = Math.ceil(Math.max(...ys)) - y + 1;
        const bmp = document.createElement("canvas");
        bmp.width = Math.max(1, bw * dpr);
        bmp.height = Math.max(1, bh * dpr);
        const b = bmp.getContext("2d")!;
        b.setTransform(dpr, 0, 0, dpr, -x * dpr, -y * dpr);
        b.beginPath();
        b.moveTo(sh.pts[0], sh.pts[1]);
        b.lineTo(sh.pts[2], sh.pts[3]);
        b.lineTo(sh.pts[4], sh.pts[5]);
        b.closePath();
        b.clip();
        // only this shard's box of the source, not the whole image
        b.drawImage(img, crop[0] + x * sc, crop[1] + y * sc, bw * sc, bh * sc, x, y, bw, bh);
        if (edge) {
          b.strokeStyle = edge; // glass/gold rim; half the width is clipped away
          b.lineWidth = 2;
          b.stroke();
        }
        return { bmp, x, y, w: bw, h: bh, s: sh };
      });
    };

    const draw = () => {
      const p = state.p;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (p < 0.001) return void ctx.drawImage(img, crop[0], crop[1], crop[2], crop[3], 0, 0, w, h); // no seams at rest
      if (!sprites.length) buildSprites(); // user scrolled before idle time
      ctx.globalAlpha = 1 - clamp((p - 0.5) * 2, 0, 1);
      for (const { bmp, x, y, w: bw, h: bh, s } of sprites) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.translate(s.cx + s.dx * p, s.cy + s.dy * p + h * 0.5 * p * p);
        ctx.rotate(s.rot * p);
        ctx.drawImage(bmp, x - s.cx, y - s.cy, bw, bh);
      }
      ctx.globalAlpha = 1;
    };

    let tween: gsap.core.Tween | undefined;
    let ro: ResizeObserver | undefined;
    const onClick = () => {
      tween?.kill();
      tween = gsap.to(state, { p: 1, duration: 1.4, ease: "power2.in", onUpdate: draw });
    };

    const onLoad = () => {
      layout();
      setReady(true);
      ro = new ResizeObserver(layout); // shortcut: resize re-shuffles shards mid-animation; rare, acceptable
      ro.observe(el);
      if (trigger === "scroll") {
        tween = gsap.to(state, {
          p: 1,
          ease: "none",
          onUpdate: draw,
          scrollTrigger: { trigger: el, start: "top top", end: "+=100%", scrub: true, pin: true },
        });
        // Created after image load, so it was registered after the triggers below it.
        // Refresh runs in registration order: sort by page position first, or later pins measure 100vh too early.
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      } else if (trigger === "load") tween = gsap.to(state, { p: 1, duration: 1.6, delay: 0.6, ease: "power2.in", onUpdate: draw });
      else el.addEventListener("click", onClick);
    };

    if (img.complete && img.naturalWidth) onLoad();
    else img.addEventListener("load", onLoad);

    return () => {
      alive = false;
      img.removeEventListener("load", onLoad);
      ro?.disconnect();
      tween?.scrollTrigger?.kill();
      tween?.kill();
      el.removeEventListener("click", onClick);
      setReady(false);
    };
  }, [src, trigger, pieces, tier, edge]);

  return (
    <div ref={wrap} className={`relative overflow-hidden ${className}`}>
      {children && <div className="absolute inset-0">{children}</div>}
      <img src={src} srcSet={srcSet} sizes={sizes} alt={alt} decoding="async" fetchPriority={priority ? "high" : undefined} loading={priority ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover" style={{ visibility: ready ? "hidden" : "visible" }} />
      {tier !== "static" && <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />}
    </div>
  );
}
