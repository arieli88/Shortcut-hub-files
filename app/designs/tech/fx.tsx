"use client";
import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { useGSAP } from "@gsap/react";
import { useMotionTier } from "@/components/motion/useMotionTier";

gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin, useGSAP);

/**
 * Headline "decodes" from noise once. The real text always holds the layout (transparent while the effect runs);
 * the noise plays in an absolute overlay, so line wraps and font loading can never shift the page.
 * SSR/static: just the real text.
 */
export function Scramble({ text, className = "" }: { text: string; className?: string }) {
  const real = useRef<HTMLSpanElement>(null);
  const fx = useRef<HTMLSpanElement>(null);
  const tier = useMotionTier();
  useGSAP(
    () => {
      if (tier === "static") return;
      const show = (overlay: boolean) => {
        real.current!.style.color = overlay ? "transparent" : ""; // not visibility: hidden text re-shown later becomes the LCP
        fx.current!.style.visibility = overlay ? "visible" : "hidden";
      };
      fx.current!.textContent = text;
      show(true);
      gsap.to(fx.current, {
        scrambleText: { text, chars: "01אבגדהוזחטיכלמנ", speed: 0.5, revealDelay: 0.3 },
        duration: tier === "full" ? 1.8 : 0.8,
        ease: "none",
        onComplete: () => show(false),
      });
      return () => show(false);
    },
    { dependencies: [tier], revertOnUpdate: true },
  );
  return (
    <h1 className={`relative ${className}`}>
      <span ref={real}>{text}</span>
      <span ref={fx} aria-hidden className="absolute inset-0 overflow-hidden break-all" style={{ visibility: "hidden" }} />
    </h1>
  );
}

/** Number counts up when it enters. SSR/static and already-visible: the final value. */
export function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const tier = useMotionTier();
  useGSAP(
    () => {
      const el = ref.current!;
      if (tier === "static" || el.getBoundingClientRect().top < innerHeight * 0.85) return;
      const o = { v: 0 };
      el.textContent = "0" + suffix;
      gsap.to(o, {
        v: to,
        duration: 1.6,
        ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 85%" },
        onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString("he-IL") + suffix),
      });
    },
    { dependencies: [tier, to], revertOnUpdate: true },
  );
  return (
    <span ref={ref}>
      {to.toLocaleString("he-IL")}
      {suffix}
    </span>
  );
}
