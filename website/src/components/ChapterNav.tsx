"use client";
import { useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/motion";
import { CHAPTERS } from "./chapters";

/** A subway line across the top: one stop per chapter, filled as you read. Clicking a stop jumps there. */
export function ChapterNav() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(-1);

  useGSAP(() => {
    const bar = root.current!;
    gsap.set(bar, { yPercent: -110 });
    ScrollTrigger.create({
      trigger: "#question",
      start: "top 80%",
      onEnter: () => gsap.to(bar, { yPercent: 0, duration: 0.4, ease: "power2.out" }),
      onLeaveBack: () => gsap.to(bar, { yPercent: -110, duration: 0.3 }),
    });
    gsap.to(".nav-fill", {
      scaleX: 1,
      ease: "none",
      scrollTrigger: { trigger: "#question", endTrigger: "#findings", start: "top center", end: "bottom bottom", scrub: true },
    });
    CHAPTERS.forEach((c, i) =>
      ScrollTrigger.create({
        trigger: `#${c.id}`,
        start: "top center",
        end: "bottom center",
        onToggle: (self) => self.isActive && setActive(i),
      })
    );
  }, []);

  const cur = CHAPTERS[Math.max(active, 0)];
  return (
    <nav ref={root} aria-label="Chapters" className="fixed inset-x-0 top-0 z-50 border-b border-rule/70 bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3 md:px-10">
        <p className="hidden shrink-0 text-xs font-semibold tracking-[0.16em] text-mute uppercase sm:block">MBTA reliability</p>
        <div className="relative flex-1">
          <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-rule" />
          <div className="nav-fill absolute inset-x-0 top-1/2 h-[3px] origin-left -translate-y-1/2 scale-x-0 bg-[linear-gradient(90deg,#DA291C,#ED8B00,#3E7BFA,#00843D)]" />
          <ol className="relative flex justify-between">
            {CHAPTERS.map((c, i) => (
              <li key={c.id}>
                <a
                  href={`#${c.id}`}
                  aria-current={i === active ? "step" : undefined}
                  title={c.label}
                  className="group flex h-6 w-6 items-center justify-center"
                >
                  <span
                    className={`block rounded-full border-2 transition-all duration-300 ${
                      i <= active ? "border-fog bg-fog" : "border-dim bg-ink"
                    } ${i === active ? "h-4 w-4" : "h-2.5 w-2.5"} group-hover:border-fog`}
                  />
                  <span className="sr-only">
                    {c.n} {c.label}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>
        <p className="w-32 shrink-0 text-right text-xs text-mute" aria-live="polite">
          <span className="text-dim">{cur.n}</span> {cur.label}
        </p>
      </div>
    </nav>
  );
}
