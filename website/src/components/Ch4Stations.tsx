"use client";
import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, revealChildren, MQ, stopOf } from "@/lib/motion";
import { linesOf, stationById, stations, stationColor, LINE_TEXT, type Year } from "@/lib/data";
import { ChapterHead } from "./ui";
import { useStore } from "./store";

export function Ch4Stations() {
  const root = useRef<HTMLElement>(null);
  const { year, setYear, station, setStation } = useStore();
  const top = stations(year).slice(0, 10);
  const max = 250;
  const sel = stationById(station, year) ?? top[0];
  const other = stationById(sel.station, year === 2025 ? 2023 : 2025);

  useGSAP(
    () => {
      const mm = revealChildren(root.current!);
      return () => mm.revert();
    },
    { scope: root }
  );
  // Bars grow into place on first view and whenever the year changes
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const bars = gsap.utils.toArray<HTMLElement>(".rank-bar", root.current);
        gsap.set(bars, { scaleX: 0 });
        ScrollTrigger.create({
          scroller: stopOf(root.current),
          trigger: ".rank-list",
          start: "top 80%",
          once: true,
          onEnter: () => gsap.to(bars, { scaleX: 1, duration: 1, ease: "power3.out", stagger: 0.06 }),
        });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [year] }
  );

  return (
    <section id="stations" ref={root} className="mx-auto max-w-[110rem] scroll-mt-16 px-6 py-20 md:px-12 2xl:px-16">
      <ChapterHead n="08" kicker="Where riders lose the most time" title="Lost time moved downtown, to the Green Line.">
        For every station we multiply daily riders by the extra wait caused by uneven train spacing. The result is rider-hours lost a
        day. In 2023 the worst five were all on the Red Line; in 2025 the worst four are all Green Line stops.
      </ChapterHead>

      <div data-reveal className="mt-12 inline-flex rounded-full border border-rule p-1" role="radiogroup" aria-label="Year">
        {([2023, 2025] as Year[]).map((y) => (
          <button key={y} role="radio" aria-checked={year === y} onClick={() => setYear(y)} className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${year === y ? "bg-fog text-ink" : "text-mute hover:text-fog"}`}>
            {y}
          </button>
        ))}
      </div>

      <div className="mt-10 grid gap-12 lg:grid-cols-[1.7fr_1fr]">
        <ol className="rank-list space-y-2" aria-label={`Top 10 stations by rider-hours lost, ${year}`}>
          {top.map((s) => {
            const on = s.station === sel.station;
            return (
              <li key={s.station}>
                <button onClick={() => setStation(s.station)} aria-pressed={on} className={`group grid w-full grid-cols-[2rem_10.5rem_1fr] items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors ${on ? "bg-panel" : "hover:bg-panel/60"}`}>
                  <span className="text-sm text-dim">{s.loss_rank}</span>
                  <span className={`truncate text-sm ${on ? "font-semibold text-white" : ""}`}>{s.station_name}</span>
                  <span className="flex items-center gap-3">
                    <span className="rank-bar block h-6 origin-left rounded-sm" style={{ width: `${(s.rider_hours_lost / max) * 100}%`, background: stationColor(s), outline: on ? "2px solid #F2C14E" : "none", outlineOffset: 2 }} />
                    <span className="text-sm font-semibold tabular-nums">{s.rider_hours_lost.toFixed(0)}</span>
                  </span>
                </button>
              </li>
            );
          })}
          <li className="flex gap-5 pt-3 text-xs text-mute">
            <span>Bar colour = line served</span>
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-[#9AA3AE]" /> two lines</span>
          </li>
        </ol>

        <aside data-reveal className="self-start rounded-2xl border border-rule bg-ink-2 p-7 lg:sticky lg:top-24" aria-live="polite">
          <p className="eyebrow">Selected station · {year}</p>
          <p className="display mt-3 text-4xl">{sel.station_name}</p>
          <p className="mt-2 flex flex-wrap gap-2 text-sm">
            {linesOf(sel).map((l) => (
              <span key={l} style={{ color: LINE_TEXT[l] }}>● {l}</span>
            ))}
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-5">
            <Stat k="Rider-hours lost a day" v={sel.rider_hours_lost.toFixed(1)} />
            <Stat k="Rank" v={`#${sel.loss_rank}`} sub={other ? `#${other.loss_rank} in ${year === 2025 ? 2023 : 2025}` : undefined} />
            <Stat k="Daily riders" v={sel.daily_entries.toLocaleString()} />
            <Stat k="Extra wait per rider" v={`${sel.extra_wait_min.toFixed(2)} min`} sub={other ? `${other.extra_wait_min.toFixed(2)} in ${year === 2025 ? 2023 : 2025}` : undefined} />
            <Stat k="Waits that were gaps" v={`${sel.gap_pct.toFixed(1)}%`} />
          </dl>
          <a href="#impact" className="mt-7 inline-block text-sm font-semibold text-gold hover:underline">See it on the riders-vs-wait map →</a>
        </aside>
      </div>
    </section>
  );
}

function Stat({ k, v, sub }: { k: string; v: string; sub?: string }) {
  return (
    <div>
      <dt className="text-xs text-dim">{k}</dt>
      <dd className="mt-1 text-xl font-semibold">{v}</dd>
      {sub && <dd className="text-xs text-mute">{sub}</dd>}
    </div>
  );
}
