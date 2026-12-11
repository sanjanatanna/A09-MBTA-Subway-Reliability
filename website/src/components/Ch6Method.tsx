"use client";
import { useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP, revealChildren, MQ, stopOf } from "@/lib/motion";
import { PIPELINE } from "@/lib/data";
import { ChapterHead, ProjectLinks } from "./ui";

const STAGES = [
  {
    k: "Collect",
    stat: "138.7M",
    sub: "raw records, 6 files",
    nb: "Notebook · Data sources",
    text: "MBTA’s open data portal: rapid-transit travel times (every train between two stops), headways (every departure at a platform) and gated station entries in 30-minute windows, for January–June of 2023 and 2025.",
    points: ["Travel times: 53.0M rows (2023) and 64.9M (2025)", "Headways: 11.7M (full-year 2023 file) and 6.8M (2025)", "Gated entries: 1.13M and 1.11M rows"],
  },
  {
    k: "Clean",
    stat: "92.4%",
    sub: "of records kept",
    nb: "Notebook Section 2 · Cleaning",
    text: "Both years were loaded into one layout so 2023 and 2025 can be compared row for row. Most removals reflect scope (months and routes outside the study), not bad data.",
    points: ["Aligned column types and the two years’ file layouts", "Mapped platform IDs to stations", "Removed unusable travel records", "Repaired 2023 Green Line Extension station IDs"],
  },
  {
    k: "Model",
    stat: "128.2M",
    sub: "clean rows in BigQuery",
    nb: "Notebook · ERD and data model",
    text: "Three fact tables at their natural grain, joined through two lookups. The station ID is the bridge between train service and ridership.",
    points: [`travel_times: ${(PIPELINE.travel / 1e6).toFixed(1)}M rows`, `headways: ${(PIPELINE.headways / 1e6).toFixed(1)}M rows`, `gated_entries: ${(PIPELINE.gated / 1e6).toFixed(2)}M rows`],
  },
  {
    k: "Measure",
    stat: "4",
    sub: "rider-focused metrics",
    nb: "Notebook Section 3 onward · SQL questions",
    text: "Each question is answered with a SQL query. Comparisons are like for like: only station pairs with 100+ trips in both years, and only platforms recorded the same way in both.",
    points: ["Expected wait = Σh² ÷ 2Σh over headways h", "Service gap = headway > 1.5× the same-year median for route, hour and day type", "Buffer = Σ(p95 − median) ÷ Σ median trip time", "Rider-hours lost = riders × extra wait ÷ 60"],
  },
  {
    k: "Share",
    stat: "2 + 1",
    sub: "dashboard pages + this site",
    nb: "Notebook · Dashboard and front end",
    text: "The results feed a two-page Tableau dashboard for planners and this interactive story for any stakeholder.",
    points: ["Page 1: is service improving?", "Page 2: where do riders still lose time?", "This site: the full narrative, with the same numbers"],
  },
];

export function Ch6Method() {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(0);
  const st = STAGES[open];

  useGSAP(
    () => {
      const mm = revealChildren(root.current!);
      mm.add(MQ.motion, () => {
        // Plays once when the pipeline comes into view; it no longer replays as you scroll back and forth.
        const tl = gsap.timeline({ paused: true });
        tl.fromTo(".pipe-fill", { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: "power2.inOut" })
          .fromTo(".pipe-node", { opacity: 0.25, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.4, stagger: 0.2, ease: "power2.out" }, 0);
        ScrollTrigger.create({ scroller: stopOf(root.current), trigger: ".pipe", start: "top 85%", once: true, onEnter: () => tl.play() });
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section id="method" ref={root} className="mx-auto max-w-[110rem] scroll-mt-16 px-6 py-20 md:px-12 2xl:px-16">
      <ChapterHead n="04" kicker="Data preparation and notebook method" title="From 138.7 million records to four honest measures.">
        Select a stage to open the matching part of our notebook.
      </ChapterHead>
      <div data-reveal className="mt-8"><ProjectLinks only="colab" /></div>

      <div className="pipe relative mt-16">
        <div className="absolute left-[10%] right-[10%] top-7 hidden h-[3px] bg-rule md:block" />
        <div className="pipe-fill absolute left-[10%] right-[10%] top-7 hidden h-[3px] origin-left bg-[linear-gradient(90deg,#DA291C,#ED8B00,#3E7BFA,#00843D)] md:block" />
        <ol className="relative grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-5">
          {STAGES.map((s, i) => (
            <li key={s.k} className="pipe-node flex flex-col items-center text-center">
              <button onClick={() => setOpen(i)} aria-expanded={open === i} aria-controls="method-panel" className="group flex flex-col items-center">
                <span className={`flex h-14 w-14 items-center justify-center rounded-full border-[3px] text-sm font-bold transition-colors ${open === i ? "border-fog bg-fog text-ink" : "border-dim bg-ink text-fog group-hover:border-fog"}`}>{i + 1}</span>
                <span className="mt-3 font-semibold">{s.k}</span>
                <span className="display mt-1 text-2xl">{s.stat}</span>
                <span className="text-xs text-mute">{s.sub}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div id="method-panel" key={open} className="mt-14 grid gap-10 rounded-2xl border border-rule bg-ink-2 p-8 motion-safe:animate-[panel_.5s_ease-out] md:grid-cols-[1fr_1fr]">
        <div>
          <p className="eyebrow">{st.nb}</p>
          <p className="display mt-3 text-3xl">{st.k}</p>
          <p className="mt-4 leading-relaxed text-mute">{st.text}</p>
        </div>
        <ul className="space-y-3 self-center">
          {st.points.map((p) => (
            <li key={p} className="flex gap-3 border-b border-rule/60 pb-3 text-sm">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gold" />
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
