"use client";
import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useMotionTier } from "@/components/motion/useMotionTier";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Marker-style highlight that sweeps across with scroll. Static: already highlighted. */
export function Sweep({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const tier = useMotionTier();
  useGSAP(
    () => {
      if (tier === "static") return;
      gsap.fromTo(
        ref.current,
        { backgroundSize: "0% 40%" },
        { backgroundSize: "100% 40%", ease: "none", scrollTrigger: { trigger: ref.current, start: "top 80%", end: "top 40%", scrub: true } },
      );
    },
    { dependencies: [tier], revertOnUpdate: true },
  );
  return (
    <span
      ref={ref}
      className="bg-no-repeat [background-position:100%_85%]"
      style={{ backgroundImage: "linear-gradient(#E4572E66,#E4572E66)", backgroundSize: "100% 40%" }}
    >
      {children}
    </span>
  );
}
