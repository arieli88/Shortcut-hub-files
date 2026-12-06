"use client";
import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useMotionTier } from "./useMotionTier";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * A framed image in the middle of the screen grows until it fills the viewport,
 * then the next room's content (children) fades in on top: "walking through a door".
 */
export function ZoomThrough({
  src,
  alt,
  frameText,
  children,
}: {
  src: string;
  alt: string;
  frameText?: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const tier = useMotionTier();

  useGSAP(
    () => {
      if (tier === "static") return;
      const frame = ref.current!.querySelector<HTMLElement>(".cw-frame")!;
      const scale = () =>
        Math.max(window.innerWidth / frame.offsetWidth, window.innerHeight / frame.offsetHeight) * 1.02;
      gsap
        .timeline({
          scrollTrigger: {
            trigger: ref.current,
            pin: true,
            scrub: tier === "full" ? 1 : true,
            end: "+=150%",
            invalidateOnRefresh: true,
          },
        })
        .to(".cw-frame-text", { autoAlpha: 0, y: -40, ease: "none", duration: 0.3 })
        .to(frame, { scale, borderRadius: 0, ease: "power1.in", duration: 1 }, 0)
        .fromTo(".cw-next", { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.4 }, 0.8);
    },
    { scope: ref, dependencies: [tier], revertOnUpdate: true },
  );

  if (tier === "static")
    return (
      <div>
        {frameText}
        <img src={src} alt={alt} className="h-[70vh] w-full object-cover" />
        <div>{children}</div>
      </div>
    );

  return (
    <div ref={ref} className="relative grid h-screen place-items-center overflow-hidden">
      <div className="cw-frame-text absolute top-[10vh] z-10 text-center">{frameText}</div>
      <div className="cw-frame h-[45vh] w-[min(60vw,640px)] overflow-hidden rounded-3xl will-change-transform">
        <img src={src} alt={alt} className="h-full w-full object-cover" />
      </div>
      <div className="cw-next absolute inset-0 z-20 grid place-items-center">{children}</div>
    </div>
  );
}
