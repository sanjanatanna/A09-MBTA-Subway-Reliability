"use client";
import { useRef } from "react";
import { gsap, useGSAP, MQ } from "@/lib/motion";
import { useRide } from "./Ride";
import { ChapterHead } from "./ui";

/** The five parts of the talk, in order. Each is a station on one line; its stops are read from the ride itself. */
export const PARTS = [
  { part: "Why", color: "#DA291C", q: "Why does reliability matter now?" },
  { part: "How", color: "#ED8B00", q: "How did we measure it?" },
  { part: "What", color: "#3D6FD9", q: "What changed for riders?" },
  { part: "Tools", color: "#00843D", q: "Explore it in our dashboard" },
  { part: "Now what", color: "#F2C14E", q: "What should the MBTA do first?" },
] as const;

export function ChRoute() {
  const root = useRef<HTMLElement>(null);
  const { stops, go } = useRide();

  // The line draws and each station lights up as you scroll through, and rewinds when you scroll back.
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MQ.motion, () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: ".route", start: "top 85%", end: "bottom 60%", scrub: 0.6 } });
      tl.fromTo(".route-line i", { scaleX: 0 }, { scaleX: 1, stagger: 0.2, ease: "none" }, 0)
        .fromTo(".route-mark", { scale: 0 }, { scale: 1, stagger: 0.2, ease: "back.out(2)" }, 0.1)
        .fromTo(".route-card", { opacity: 0, y: 60 }, { opacity: 1, y: 0, stagger: 0.2, ease: "power2.out" }, 0.1);
    });
    return () => mm.revert();
  }, { scope: root });

  return (
    <section ref={root} className="mx-auto max-w-[110rem] px-6 py-12 md:px-12 md:py-14 2xl:px-16">
      <ChapterHead n="02" kicker="The route" title={<>Five stations, one question: <em className="text-gold">can riders count on the T again?</em></>}>
        We follow the same route as a service review: why it matters, how we measured it, what changed, the dashboard we built to explore it, and what to
        fix next. Every number starts from the 138.7 million records described in Part 2.
      </ChapterHead>

      <div className="route mt-12">
        <div className="route-line" aria-hidden="true">
          {PARTS.map((p) => <i key={p.part} style={{ background: p.color }} />)}
        </div>
        <ol className="route-grid">
          {PARTS.map((p, n) => {
            const mine = stops.map((s, i) => ({ ...s, i })).filter((s) => s.part === p.part);
            return (
              <li key={p.part} className="route-stop" style={{ ["--c" as string]: p.color }}>
                <span className="route-mark" aria-hidden="true" />
                <div className="route-card">
                  <p className="route-n">Part {n + 1}</p>
                  <p className="display route-name">{p.part}</p>
                  <p className="route-q">{p.q}</p>
                  <ul className="route-list">
                    {mine.map((s) => (
                      <li key={s.id}>
                        <button onClick={() => go(s.i)}>
                          <span className="route-i">{String(s.i + 1).padStart(2, "0")}</span>
                          <span>{s.name}</span>
                          <span aria-hidden="true" className="route-go">→</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
