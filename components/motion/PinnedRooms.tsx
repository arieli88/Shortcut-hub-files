"use client";
import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useMotionTier } from "./useMotionTier";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Rooms stacked in one pinned viewport. Scrolling wipes each next room up over the previous
 * one (clip-path) while its content settles from a slight zoom. Static tier: normal sections.
 * Each room should fill the screen (give it its own background).
 */
export function PinnedRooms({ rooms, className = "" }: { rooms: ReactNode[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const tier = useMotionTier();

  useGSAP(
    () => {
      if (tier === "static") return;
      const els = gsap.utils.toArray<HTMLElement>(".cw-room");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: ref.current,
          pin: true,
          scrub: tier === "full" ? 1 : true,
          end: () => "+=" + window.innerHeight * (els.length - 1),
          invalidateOnRefresh: true,
        },
      });
      els.slice(1).forEach((el) => {
        tl.fromTo(el, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none" });
        if (tier === "full") tl.from(el.querySelector(".cw-room-inner"), { scale: 1.15, ease: "none" }, "<");
      });
    },
    { scope: ref, dependencies: [tier], revertOnUpdate: true },
  );

  if (tier === "static")
    return (
      <div className={className}>
        {rooms.map((r, i) => (
          <section key={i} className="relative min-h-screen">
            {r}
          </section>
        ))}
      </div>
    );

  return (
    <div ref={ref} className={`relative h-screen overflow-hidden ${className}`}>
      {rooms.map((r, i) => (
        <section key={i} className="cw-room absolute inset-0 overflow-hidden" style={{ zIndex: i }}>
          <div className="cw-room-inner h-full w-full">{r}</div>
        </section>
      ))}
    </div>
  );
}
