"use client";
import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotionTier } from "./useMotionTier";

gsap.registerPlugin(ScrollTrigger);

/** Wrap the page once (in layout). Lenis only on the "full" tier; native scroll otherwise. */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const tier = useMotionTier();
  useEffect(() => {
    if (tier !== "full") return;
    const lenis = new Lenis({ lerp: 0.1 });
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, [tier]);
  return <>{children}</>;
}
