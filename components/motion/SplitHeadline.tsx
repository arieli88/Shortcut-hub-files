"use client";
import { useRef, type ElementType, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { useMotionTier } from "./useMotionTier";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

/**
 * Masked line-by-line reveal when the headline enters the viewport.
 * Hebrew: split by "lines" or "words" only. "chars" breaks niqqud and final letters.
 */
export function SplitHeadline({
  children,
  as: Tag = "h2",
  className = "",
}: {
  children: ReactNode;
  as?: ElementType;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const tier = useMotionTier();

  useGSAP(
    () => {
      if (tier === "static") return;
      // Already on screen when motion turned on (tier resolves ~1s after hydration): don't hide and replay visible text.
      if (ref.current!.getBoundingClientRect().top < window.innerHeight * 0.85) return;
      SplitText.create(ref.current!, {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, {
            yPercent: 110,
            duration: tier === "full" ? 1 : 0.5,
            stagger: 0.08,
            ease: "expo.out",
            scrollTrigger: { trigger: ref.current, start: "top 85%" },
          }),
      });
    },
    { scope: ref, dependencies: [tier], revertOnUpdate: true },
  );

  return (
    // key: SplitText rewrites this DOM; new text must remount instead of letting React reconcile split nodes.
    <Tag ref={ref} className={className} key={typeof children === "string" ? children : undefined}>
      {children}
    </Tag>
  );
}
