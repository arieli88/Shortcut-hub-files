"use client";
import { useEffect, useState } from "react";

export type MotionTier = "full" | "reduced" | "static";

// One probe per page load, shared by every component.
let probe: Promise<MotionTier> | null = null;

function detect(): Promise<MotionTier> {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve("static");
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  const weak =
    nav.connection?.saveData === true ||
    (nav.hardwareConcurrency ?? 8) <= 4 ||
    (nav.deviceMemory ?? 8) <= 4;
  if (weak) return Promise.resolve("reduced");
  // FPS probe: fewer than 50 frames in one second -> reduced.
  // Timed from the first frame (not from now) and only while visible: background tabs pause rAF.
  return new Promise((resolve) => {
    // rAF can be throttled without document.hidden (embedded/hidden panes, power saving): never hang
    setTimeout(() => resolve("reduced"), 2500);
    const run = () => {
      let frames = 0, start = -1;
      const tick = (t: number) => {
        if (start < 0) start = t;
        frames++;
        if (t - start < 1000) requestAnimationFrame(tick);
        else resolve(frames < 50 ? "reduced" : "full");
      };
      requestAnimationFrame(tick);
    };
    if (!document.hidden) return run();
    const onVis = () => !document.hidden && (document.removeEventListener("visibilitychange", onVis), run());
    document.addEventListener("visibilitychange", onVis);
  });
}

/**
 * "static" on the server and first paint (real content, no motion),
 * then upgrades on the client. Components must render meaningful content for "static".
 */
export function useMotionTier(): MotionTier {
  return useMotionTierState().tier;
}

/** Same, plus `ready`: false until the probe resolved (so "static" may still become "full"). */
export function useMotionTierState(): { tier: MotionTier; ready: boolean } {
  const [s, setS] = useState<{ tier: MotionTier; ready: boolean }>({ tier: "static", ready: false });
  useEffect(() => {
    let alive = true;
    (probe ??= detect()).then((t) => alive && setS({ tier: t, ready: true }));
    return () => {
      alive = false;
    };
  }, []);
  return s;
}
