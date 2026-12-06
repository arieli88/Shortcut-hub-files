"use client";
/* hero: the photo is cut into triangles that push away from the pointer */
import { useEffect, useRef, type RefObject } from "react";

type Shard = { t: number[][]; cx: number; cy: number; ox: number; oy: number; r: number; k: number; s: number };

export function Shatter({ repaint }: { repaint: RefObject<() => void> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, cx = cv.getContext("2d")!, src = document.createElement("canvas"), sx = src.getContext("2d")!;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1800&q=70";
    let W = 0, Hh = 0, shards: Shard[] = [], mouse = { x: -1e4, y: -1e4 }, moving = 0, raf = 0;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    function paintSrc() {
      if (!W) return;
      src.width = W; src.height = Hh;
      const neon = document.documentElement.dataset.skin === "neon";
      const g = sx.createLinearGradient(0, 0, W, Hh);
      g.addColorStop(0, neon ? "#1b0f4a" : "#ff4d1c"); g.addColorStop(1, neon ? "#04221d" : "#1c1c1c");
      sx.fillStyle = g; sx.fillRect(0, 0, W, Hh);
      if (img.complete && img.naturalWidth) {
        const s = Math.max(W / img.width, Hh / img.height), w = img.width * s, h = img.height * s;
        sx.drawImage(img, (W - w) / 2, (Hh - h) / 2, w, h);
        sx.fillStyle = neon ? "rgba(40,10,120,.35)" : "rgba(255,77,28,.18)"; sx.fillRect(0, 0, W, Hh);
      }
      sx.fillStyle = "rgba(0,0,0,.25)"; sx.fillRect(0, 0, W, Hh);
      moving = 60;
    }
    function build() {
      const d = Math.min(devicePixelRatio, 2);
      W = cv.clientWidth; Hh = cv.clientHeight;
      if (!W || !Hh) return;
      cv.width = W * d; cv.height = Hh * d; cx.setTransform(d, 0, 0, d, 0, 0);
      const S = W < 700 ? 60 : 80, cols = Math.ceil(W / S) + 1, rows = Math.ceil(Hh / S) + 1, P: number[][][] = [];
      for (let r = 0; r <= rows; r++) {
        P[r] = [];
        for (let c = 0; c <= cols; c++) {
          const edge = r === 0 || c === 0 || r === rows || c === cols;
          P[r][c] = [c * S + (edge ? 0 : (Math.random() - 0.5) * S * 0.8), r * S + (edge ? 0 : (Math.random() - 0.5) * S * 0.8)];
        }
      }
      shards = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const a = P[r][c], b = P[r][c + 1], e = P[r + 1][c + 1], f = P[r + 1][c];
        for (const t of Math.random() < 0.5 ? [[a, b, e], [a, e, f]] : [[a, b, f], [b, e, f]])
          shards.push({ t, cx: (t[0][0] + t[1][0] + t[2][0]) / 3, cy: (t[0][1] + t[1][1] + t[2][1]) / 3, ox: 0, oy: 0, r: 0, k: 0.6 + Math.random() * 0.8, s: Math.random() < 0.5 ? -1 : 1 });
      }
      paintSrc();
    }
    function draw() {
      raf = requestAnimationFrame(draw);
      if (!W || !Hh) { if (cv.clientWidth) build(); return; }
      if (moving <= 0 || !src.width) return;
      moving--;
      cx.fillStyle = getComputedStyle(document.body).backgroundColor; cx.fillRect(0, 0, W, Hh);
      const R = Math.min(W, Hh) * 0.32;
      for (const s of shards) {
        const dx = s.cx - mouse.x, dy = s.cy - mouse.y, d = Math.hypot(dx, dy) || 1, f = reduce ? 0 : Math.max(0, 1 - d / R) ** 2;
        const tx = (dx / d) * f * 90 * s.k, ty = (dy / d) * f * 90 * s.k, tr = f * 0.5 * s.s * s.k;
        s.ox += (tx - s.ox) * 0.14; s.oy += (ty - s.oy) * 0.14; s.r += (tr - s.r) * 0.14;
        if (Math.abs(s.ox - tx) > 0.1 || Math.abs(s.r - tr) > 0.002) moving = Math.max(moving, 2);
        cx.save(); cx.translate(s.cx + s.ox, s.cy + s.oy); cx.rotate(s.r); cx.translate(-s.cx, -s.cy);
        cx.beginPath(); cx.moveTo(s.t[0][0], s.t[0][1]); cx.lineTo(s.t[1][0], s.t[1][1]); cx.lineTo(s.t[2][0], s.t[2][1]); cx.closePath();
        cx.save(); cx.clip(); cx.drawImage(src, 0, 0, W, Hh); cx.restore();
        const m = Math.min(1, Math.hypot(s.ox, s.oy) / 20);
        if (m > 0.02) { cx.strokeStyle = `rgba(255,255,255,${0.5 * m})`; cx.lineWidth = 1; cx.stroke(); }
        cx.restore();
      }
    }
    const host = cv.parentElement!;
    const move = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; moving = 90; };
    const leave = () => { mouse = { x: -1e4, y: -1e4 }; moving = 90; };
    img.onload = paintSrc;
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    addEventListener("resize", build);
    repaint.current = paintSrc;
    build(); draw();
    return () => { cancelAnimationFrame(raf); host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave); removeEventListener("resize", build); };
  }, [repaint]);
  return <canvas id="shatter" ref={ref} aria-hidden="true" />;
}
