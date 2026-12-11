"use client";
import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, MQ, stopOf } from "@/lib/motion";

/** Renders the exact final value on the server; with motion allowed, counts up once when scrolled into view. */
export function CountUp({ value, format, className }: { value: number; format: (n: number) => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useGSAP(() => {
    const el = ref.current!;
    const mm = gsap.matchMedia();
    mm.add(MQ.motion, () => {
      const o = { v: 0 };
      el.textContent = format(0);
      const t = gsap.to(o, {
        v: value,
        duration: 1.6,
        ease: "power2.out",
        paused: true,
        onUpdate: () => { el.textContent = format(o.v); },
        onComplete: () => { el.textContent = format(value); },
      });
      ScrollTrigger.create({ scroller: stopOf(el), trigger: el, start: "top 90%", once: true, onEnter: () => t.play() });
      return () => { el.textContent = format(value); };
    });
  }, []);
  return (
    <span ref={ref} className={className}>
      {format(value)}
    </span>
  );
}
