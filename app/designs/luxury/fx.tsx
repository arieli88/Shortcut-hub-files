"use client";
import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useMotionTier } from "@/components/motion/useMotionTier";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** A band of light passes across gold text as it scrolls through the screen. */
export function LightSweep({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const tier = useMotionTier();
  useGSAP(
    () => {
      if (tier === "static") return;
      gsap.fromTo(
        ref.current,
        { backgroundPosition: "150% 0" },
        { backgroundPosition: "-50% 0", ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } },
      );
    },
    { dependencies: [tier], revertOnUpdate: true },
  );
  return (
    <h2
      ref={ref}
      className={`bg-clip-text text-transparent ${className}`}
      style={{
        backgroundImage: "linear-gradient(100deg,#C9A96E 40%,#FFF3D6 50%,#C9A96E 60%)",
        backgroundSize: "300% 100%",
        backgroundPosition: "50% 0",
      }}
    >
      {children}
    </h2>
  );
}

/** Hero title that lifts away as the shatter starts, so it never overlaps what is revealed. */
export function FadeOnScroll({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const tier = useMotionTier();
  useGSAP(
    () => {
      if (tier === "static") return;
      gsap.to(ref.current, { autoAlpha: 0, y: -60, ease: "none", scrollTrigger: { start: 0, end: "+=30%", scrub: true } });
    },
    { dependencies: [tier], revertOnUpdate: true },
  );
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/** Photo that settles from a slow zoom as it crosses the viewport. */
export function SlowZoom({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const tier = useMotionTier();
  useGSAP(
    () => {
      if (tier === "static") return;
      gsap.fromTo(
        "img",
        { scale: 1.18 },
        { scale: 1, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } },
      );
    },
    { scope: ref, dependencies: [tier], revertOnUpdate: true },
  );
  return (
    <div ref={ref} className="aspect-[4/5] overflow-hidden">
      <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover brightness-75 sepia-[.35]" />
    </div>
  );
}
