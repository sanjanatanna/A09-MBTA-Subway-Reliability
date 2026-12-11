"use client";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

// Transitions always finish on time: never stretch an animation when frames arrive late.
if (typeof window !== "undefined") { gsap.registerPlugin(ScrollTrigger, useGSAP); gsap.ticker.lagSmoothing(0); }

export { gsap, ScrollTrigger, useGSAP };

/** Every chapter lives in its own full-screen stop that scrolls on its own; triggers watch that stop. */
export const stopOf = (el: Element | null | undefined) => (el?.closest(".stop") as HTMLElement | null) ?? undefined;

/** Media conditions shared by every animation: under reduced motion, content is simply shown. */
export const MQ = {
  motion: "(prefers-reduced-motion: no-preference)",
  reduce: "(prefers-reduced-motion: reduce)",
};

/** Fade-and-rise every [data-reveal] child of `scope` as it enters the viewport. */
export function revealChildren(scope: Element) {
  const mm = gsap.matchMedia();
  mm.add(MQ.motion, () => {
    const els = gsap.utils.toArray<HTMLElement>("[data-reveal]", scope);
    gsap.set(els, { opacity: 0, y: 28 });
    ScrollTrigger.batch(els, {
      scroller: stopOf(scope),
      start: "top 88%",
      once: true,
      onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.08 }),
    });
  });
  return mm;
}
