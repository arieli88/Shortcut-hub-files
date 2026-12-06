"use client";
import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useMotionTier } from "@/components/motion/useMotionTier";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Fixed sky behind the page: dawn → day → dusk across the whole scroll, hills drift slowly. */
export function Sky() {
  const ref = useRef<HTMLDivElement>(null);
  const tier = useMotionTier();
  useGSAP(
    () => {
      if (tier === "static") return;
      const st = { start: 0, end: "max", scrub: tier === "full" ? 1.5 : true };
      gsap.timeline({ scrollTrigger: st }).to(".sky-day", { opacity: 1, ease: "none" }).to(".sky-dusk", { opacity: 1, ease: "none" });
      gsap.to(".hill-back", { yPercent: -6, ease: "none", scrollTrigger: { ...st } });
      gsap.to(".hill-front", { yPercent: -14, ease: "none", scrollTrigger: { ...st } });
    },
    { scope: ref, dependencies: [tier], revertOnUpdate: true },
  );
  return (
    <div ref={ref} aria-hidden className="fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0" style={{ background: "linear-gradient(#F7D9E3, #FCE8D5 60%, #FFF6EC)" }} />
      <div className="sky-day absolute inset-0 opacity-0" style={{ background: "linear-gradient(#CFE3F5, #EEF4FA 60%, #F7F7F8)" }} />
      <div className="sky-dusk absolute inset-0 opacity-0" style={{ background: "linear-gradient(#B9A3D9, #F2B8A0 55%, #F2A65A)" }} />
      <svg className="hill-back absolute bottom-[-6%] w-full" viewBox="0 0 1440 320" preserveAspectRatio="none" style={{ height: "38vh" }}>
        <path d="M0 220 C 240 140 420 180 640 150 S 1100 90 1440 170 V320 H0Z" fill="#ffffff" fillOpacity=".45" />
      </svg>
      <svg className="hill-front absolute bottom-[-14%] w-full" viewBox="0 0 1440 320" preserveAspectRatio="none" style={{ height: "34vh" }}>
        <path d="M0 250 C 300 190 520 260 820 210 S 1240 180 1440 230 V320 H0Z" fill="#ffffff" fillOpacity=".7" />
      </svg>
    </div>
  );
}

/** Thin progress bar: fills as the visitor reads down the page. */
export function ReadBar() {
  const ref = useRef<HTMLDivElement>(null);
  const tier = useMotionTier();
  useGSAP(
    () => {
      if (tier === "static") return;
      gsap.fromTo(".bar-fill", { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: true } });
    },
    { scope: ref, dependencies: [tier], revertOnUpdate: true },
  );
  return (
    <div ref={ref} className="h-[3px] w-24 overflow-hidden rounded-full bg-[#1E1E24]/10">
      <div className="bar-fill h-full origin-[100%_50%] rounded-full bg-[#1E1E24]" />
    </div>
  );
}
