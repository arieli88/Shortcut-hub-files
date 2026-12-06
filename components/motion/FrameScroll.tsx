"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotionTierState } from "./useMotionTier";

gsap.registerPlugin(ScrollTrigger);

export type FrameSequence = {
  count: number; width: number; height: number; pattern: string; // "f{i3}.webp"
  labels?: string[]; anchors?: [number, number][][]; // per frame, per label: [x, y] in frame pixels
};

const frameUrl = (base: string, pattern: string, i: number) => `${base}/${pattern.replace("{i3}", String(i).padStart(3, "0"))}`;

/** load order: every 8th frame, then every 4th, 2nd, 1st: the scrub works at once and sharpens as it loads */
function loadOrder(n: number) {
  const seen = new Set<number>(), out: number[] = [];
  for (const step of [8, 4, 2, 1]) for (let i = 0; i < n; i += step) if (!seen.has(i)) seen.add(i), out.push(i);
  if (!seen.has(n - 1)) out.splice(1, 0, n - 1); // last frame early: the "fully exploded" state
  return out;
}

/**
 * Apple-style image-sequence scrub: a pre-rendered video (frames from scripts/render-sequence.py,
 * or any exported video frames) drawn on a canvas, frame = scroll position.
 * mode "pin": own section, pinned. mode "background": fixed behind the page, page scroll drives it.
 * The first frame is a real <img> (SSR, LCP, no-JS); static tier shows the last frame, no scrub.
 */
export function FrameScroll({
  sequence,
  base,
  alt,
  mode = "pin",
  track,
  range = [0, 1],
  shift = 0,
  ink = "#1E2430",
  className = mode === "background" ? "pointer-events-none fixed inset-0 -z-10" : "h-screen w-full",
  pinLength = "+=250%",
  theme = "light",
  children,
}: {
  sequence: FrameSequence;
  base: string;
  alt: string;
  mode?: "pin" | "background";
  track?: string;
  range?: [number, number];
  /** desktop only: move the frames sideways, fraction of width (positive = left) */
  shift?: number;
  ink?: string;
  className?: string;
  pinLength?: string;
  /** label pills: "light" (white pill, dark text) for light backgrounds, "dark" for dark ones */
  theme?: "light" | "dark";
  /** overlay content that stays with the pinned section (titles, captions) */
  children?: ReactNode;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const { tier, ready } = useMotionTierState();
  const { count, width: FW, height: FH, pattern, labels = [], anchors } = sequence;

  useEffect(() => {
    if (!ready) return;
    const el = wrap.current!, cv = canvas.current!, ctx = cv.getContext("2d")!;
    const frames: (ImageBitmap | HTMLImageElement | undefined)[] = new Array(count);
    let alive = true, cur = tier === "static" ? count - 1 : 0, drawn = -1;
    let box = { x: 0, y: 0, w: 0, h: 0 }, dpr = 1;
    const labelEls = [...el.querySelectorAll<HTMLDivElement>("[data-label]")];
    const NS = "http://www.w3.org/2000/svg";
    const lines = labels.map(() => {
      const l = document.createElementNS(NS, "line");
      l.setAttribute("stroke", ink);
      l.setAttribute("stroke-width", "1");
      const d = document.createElementNS(NS, "circle");
      d.setAttribute("r", "2.5");
      d.setAttribute("fill", ink);
      svg.current!.append(l, d);
      return { l, d };
    });

    const nearestLoaded = (i: number) => {
      for (let k = 0; k < count; k++) {
        if (frames[i - k]) return i - k;
        if (frames[i + k]) return i + k;
      }
      return -1;
    };

    const draw = () => {
      const i = nearestLoaded(cur);
      if (i < 0) return;
      if (i !== drawn) {
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.drawImage(frames[i]!, box.x * dpr, box.y * dpr, box.w * dpr, box.h * dpr);
        drawn = i;
        if (poster.current) poster.current.style.visibility = "hidden";
      }
      // labels: anchors of the frame on screen, fade in over the last third, none on phones
      const W = el.clientWidth, small = W < 640;
      const p = cur / (count - 1);
      const a = small || !anchors ? 0 : Math.min(1, Math.max(0, (p - 0.55) / 0.3));
      if (!anchors) return;
      const pts = anchors[i].map(([fx, fy], j) => {
        const x = box.x + (fx / FW) * box.w, y = box.y + (fy / FH) * box.h;
        return { j, x, y, ly: y, side: x > box.x + box.w / 2 ? 1 : -1, lw: labelEls[j].offsetWidth };
      });
      const gap = 48, pad = 8, minGap = 24;
      for (const s of [1, -1]) {
        let prev = -Infinity;
        pts.filter((q) => q.side === s).sort((q1, q2) => q1.y - q2.y).forEach((q) => {
          q.ly = Math.max(q.y, prev + minGap);
          prev = q.ly;
        });
      }
      pts.forEach(({ j, x, y, ly, side, lw }) => {
        const lx = side > 0 ? Math.min(Math.max(x + gap, box.x + box.w * 0.86), W - lw - pad * 2) : Math.max(Math.min(x - gap, box.x + box.w * 0.14), lw + pad * 2);
        const { l, d } = lines[j];
        l.setAttribute("x1", String(x)); l.setAttribute("y1", String(y));
        l.setAttribute("x2", String(lx)); l.setAttribute("y2", String(ly));
        l.setAttribute("opacity", String(a * 0.7));
        d.setAttribute("cx", String(x)); d.setAttribute("cy", String(y));
        d.setAttribute("opacity", String(a));
        labelEls[j].style.opacity = String(a);
        labelEls[j].style.transform = `translate(${side > 0 ? lx + pad : lx - pad - lw}px, ${ly - 10}px)`;
      });
    };

    const resize = () => {
      const W = el.clientWidth, H = el.clientHeight;
      dpr = Math.min(devicePixelRatio, 2);
      cv.width = W * dpr;
      cv.height = H * dpr;
      svg.current!.setAttribute("viewBox", `0 0 ${W} ${H}`);
      // contain; phones (background mode) a bit larger and lifted into the top half
      const phone = W < 768;
      const s = Math.min(W / FW, H / FH) * (phone ? 1.25 : 0.9);
      const w = FW * s, h = FH * s;
      const off = shift && !phone ? -shift * W : 0;
      const lift = mode === "background" && phone ? -0.17 * H : 0;
      box = { x: (W - w) / 2 + off, y: (H - h) / 2 + lift, w, h };
      drawn = -1;
      draw();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    // progressive loading (static tier: only the last frame). The hero shows frame 0 (the <img>) anyway,
    // so start on the first scroll or after 3s idle: keeps ~2-4MB of frames off the page-load path (TBT/LCP).
    let kick = () => {};
    const started = new Promise<void>((res) => {
      kick = res;
      if (tier === "static") return res();
      addEventListener("scroll", res as () => void, { once: true, passive: true });
      // idle callbacks (and scroll events) can stall when the tab isn't rendering: the timeout guarantees a start
      setTimeout(() => ("requestIdleCallback" in window ? requestIdleCallback(() => res(), { timeout: 1500 }) : res()), 3000);
    });
    (async () => {
      await started;
      const order = tier === "static" ? [count - 1] : loadOrder(count);
      for (const i of order) {
        if (!alive) return;
        const img = new Image();
        img.src = frameUrl(base, pattern, i);
        try {
          await img.decode();
          frames[i] = "createImageBitmap" in window ? await createImageBitmap(img) : img;
        } catch {
          continue; // a missing frame just falls back to its neighbor
        }
        if (Math.abs(i - cur) <= 8 || i === count - 1) draw();
      }
    })();

    let tween: gsap.core.Tween | undefined;
    if (tier !== "static") {
      const state = { p: 0 };
      tween = gsap.to(state, {
        p: 1,
        ease: "none",
        onUpdate: () => {
          const q = Math.min(1, Math.max(0, (state.p - range[0]) / (range[1] - range[0])));
          const next = Math.round(q * (count - 1));
          if (next !== cur) {
            cur = next;
            draw();
          }
        },
        scrollTrigger:
          mode === "background"
            ? { trigger: (track && document.querySelector(track)) || document.documentElement, start: "top top", end: "bottom bottom", scrub: tier === "full" ? 0.5 : true }
            : { trigger: el, start: "top top", end: pinLength, scrub: tier === "full" ? 0.5 : true, pin: true },
      });
      if (mode === "pin") {
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      }
    }
    return () => {
      alive = false;
      kick();
      ro.disconnect();
      tween?.scrollTrigger?.kill();
      tween?.kill();
      lines.forEach(({ l, d }) => { l.remove(); d.remove(); });
      frames.forEach((f) => f && "close" in f && f.close());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, tier, sequence, base, mode, track, range.join(), shift, ink, pinLength]);

  return (
    <div
      ref={wrap}
      role="img"
      aria-label={alt}
      className={`${mode === "pin" ? "relative " : ""}overflow-hidden [--k:1.25] md:[--k:0.9] md:[--off:calc(var(--shift)*-100vw)] ${mode === "background" ? "[--lift:-17vh] md:[--lift:0vh]" : ""} ${className}`}
      style={{ ["--shift" as string]: shift, ["--ar" as string]: FW / FH }}
    >
      {/* first frame as a real image (SSR, LCP). Placed by the same math as the canvas, in pure CSS,
          so nothing moves when JS takes over (no CLS). Container = viewport in both modes. */}
      <img
        ref={poster}
        src={frameUrl(base, pattern, 0)}
        alt=""
        fetchPriority="high"
        className="absolute left-1/2 top-1/2 max-w-none"
        style={{
          width: "min(calc(var(--k) * 100vw), calc(var(--k) * 100vh * var(--ar)))",
          aspectRatio: `${FW} / ${FH}`,
          transform: "translate(calc(-50% + var(--off, 0px)), calc(-50% + var(--lift, 0vh)))",
        }}
      />
      <canvas ref={canvas} aria-hidden className="absolute inset-0 block h-full w-full" />
      <svg ref={svg} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
      {labels.map((t) => (
        <div
          key={t}
          data-label
          dir="ltr"
          aria-hidden
          className={`pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-[.08em] opacity-0 shadow-sm backdrop-blur sm:text-xs ${theme === "dark" ? "border border-white/15 bg-white/10" : "bg-white/80"}`}
          style={{ color: ink }}
        >
          {t}
        </div>
      ))}
      {children && <div className="pointer-events-none absolute inset-0">{children}</div>}
    </div>
  );
}
