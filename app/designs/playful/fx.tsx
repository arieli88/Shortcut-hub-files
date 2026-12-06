"use client";
import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useMotionTier } from "@/components/motion/useMotionTier";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Endless strip. RTL: moves toward the start (right) side. Stops for reduced motion. */
export function Marquee({ items }: { items: string[] }) {
  const row = items.map((t, i) => (
    <span key={i} className="mx-6 shrink-0">
      {t} ✦
    </span>
  ));
  return (
    <div className="overflow-hidden border-y-4 border-black bg-[#0047FF] py-4 text-3xl text-white">
      <style>{`@keyframes mq{to{transform:translateX(50%)}}@media (prefers-reduced-motion:reduce){.mq{animation:none!important}}`}</style>
      <div className="mq flex w-max" style={{ animation: "mq 18s linear infinite" }}>
        {row}
        {row}
      </div>
    </div>
  );
}

/** Stickers fall in and bounce when the section arrives. Already on screen at load: stay put. */
export function StickerDrop({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const tier = useMotionTier();
  useGSAP(
    () => {
      if (tier === "static" || ref.current!.getBoundingClientRect().top < innerHeight * 0.8) return;
      gsap.from(".sticker", {
        y: () => -innerHeight * 0.8,
        rotate: () => gsap.utils.random(-50, 50),
        ease: tier === "full" ? "bounce.out" : "power2.out",
        duration: tier === "full" ? 1.2 : 0.5,
        stagger: 0.12,
        scrollTrigger: { trigger: ref.current, start: "top 75%" },
      });
    },
    { scope: ref, dependencies: [tier], revertOnUpdate: true },
  );
  return (
    <div ref={ref} className="flex flex-wrap justify-center gap-6">
      {children}
    </div>
  );
}
