"use client";
import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useMotionTier } from "./useMotionTier";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Vertical scroll drives a horizontal track of full-screen rooms.
 * RTL-aware: in dir="rtl" the track moves toward the reading direction (rooms enter from the left).
 * Static tier: native horizontal scroll with snap.
 */
export function HorizontalRooms({ rooms, className = "" }: { rooms: ReactNode[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const tier = useMotionTier();

  useGSAP(
    () => {
      if (tier === "static") return;
      const track = ref.current!.querySelector<HTMLElement>(".cw-track")!;
      const sign = getComputedStyle(track).direction === "rtl" ? 1 : -1;
      const dist = () => track.scrollWidth - ref.current!.clientWidth; // not innerWidth: that includes the scrollbar
      gsap.to(track, {
        x: () => sign * dist(),
        ease: "none",
        scrollTrigger: {
          trigger: ref.current,
          pin: true,
          scrub: tier === "full" ? 1 : true,
          end: () => "+=" + dist(),
          invalidateOnRefresh: true,
        },
      });
    },
    { scope: ref, dependencies: [tier], revertOnUpdate: true },
  );

  const roomEls = rooms.map((r, i) => (
    <section key={i} className="relative h-screen w-[100cqw] shrink-0 snap-start overflow-hidden">
      {r}
    </section>
  ));

  if (tier === "static")
    return <div className={`@container flex snap-x snap-mandatory overflow-x-auto ${className}`}>{roomEls}</div>;

  return (
    <div ref={ref} className={`@container overflow-hidden ${className}`}>
      <div className="cw-track flex w-max">{roomEls}</div>
    </div>
  );
}
