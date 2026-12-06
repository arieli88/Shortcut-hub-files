"use client";
import { useRef, useState } from "react";
import { DotLottieReact, type DotLottie } from "@lottiefiles/dotlottie-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useMotionTier } from "./useMotionTier";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Lottie (.json or .lottie) that either scrubs with scroll or plays only while on screen.
 * Static tier: first frame, paused. Reduced: plays once, no loop.
 */
export function ScrollLottie({
  src,
  scrub = false,
  className = "",
  label,
}: {
  src: string;
  scrub?: boolean;
  className?: string;
  label?: string; // if the animation carries meaning; otherwise it is decorative
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [player, setPlayer] = useState<DotLottie | null>(null);
  const tier = useMotionTier();

  useGSAP(
    (_ctx, contextSafe) => {
      if (!player || tier === "static" || !contextSafe) return;
      // "load" fires later, outside this context: contextSafe makes its triggers revert with it.
      const start = contextSafe(() => {
        if (scrub)
          ScrollTrigger.create({
            trigger: ref.current,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
            onUpdate: (st) => player.setFrame(st.progress * (player.totalFrames - 1)),
          });
        else
          ScrollTrigger.create({
            trigger: ref.current,
            onToggle: (st) => (st.isActive ? player.play() : player.pause()),
          });
      });
      if (player.isLoaded) start();
      else player.addEventListener("load", start);
      return () => player.removeEventListener("load", start);
    },
    { scope: ref, dependencies: [player, tier, scrub], revertOnUpdate: true },
  );

  return (
    <div ref={ref} className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <DotLottieReact
        src={src}
        autoplay={false}
        loop={tier === "full" && !scrub}
        dotLottieRefCallback={setPlayer}
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}
