"use client";
import { useRef } from "react";
import { useGSAP, revealChildren } from "@/lib/motion";
import { ChapterHead, ProjectLinks } from "./ui";
import { useStore, goTo, type Metric } from "./store";
import { LINE_COLOR, type LineName, type Year } from "@/lib/data";

type Act = { metric?: Metric; line?: LineName; station?: string; year?: Year; target: string };
const FINDINGS: { n: string; big: string; title: string; body: string; act: Act; cta: string }[] = [
  { n: "1", big: "−39%", title: "Speed is back on Red, Orange and Blue", body: "Red waits fell from 13.2 to 8.0 minutes and Orange from 11.8 to 7.3, while carrying 12–21% more riders.", act: { target: "cmp-wait" }, cta: "See the comparison" },
  { n: "2", big: "8.4%", title: "Steadiness slipped on Red and Orange", body: "Orange service gaps almost doubled from 4.3%; Red’s buffer time grew to 35% of the trip.", act: { target: "cmp-gaps" }, cta: "See service gaps" },
  { n: "3", big: "+6.5%", title: "The Green Line got slower everywhere", body: "Longer waits at every hour, and every branch slower in every track zone; Green-C downtown +9.8%.", act: { line: "Green", target: "lines" }, cta: "Open the Green Line" },
  { n: "4", big: "242", title: "Lost time sits at four downtown stops", body: "North Station alone loses 242 rider-hours a day; Copley, Park Street and Haymarket follow.", act: { station: "place-north", year: 2025, target: "stations" }, cta: "Open North Station" },
];

/* Recommendations, written as transit service advisories. Each meter shows 2023, 2025 and the target on one track. */
type Meter = { label: string; min: number; max: number; v23: number; v25: number; target: number; fmt: (n: number) => string; targetLabel: string };
const RECS: { line: LineName[]; where: string; a: string; how: string; ev: string; chips?: string[]; meter: Meter; act: Act; cta: string }[] = [
  {
    line: ["Green"], where: "Green Line · downtown subway",
    a: "Even out Green Line spacing downtown",
    how: "Trial headway-based dispatching, holding trains to keep even gaps instead of running to the timetable.",
    ev: "4 of the top 5 stations for lost time are here; 21.8% of a Green wait is caused by bunching.",
    chips: ["North Station", "Park Street", "Copley", "Haymarket"],
    meter: { label: "Share of Green wait caused by bunching", min: 15, max: 25, v23: 20.1, v25: 21.8, target: 20, fmt: (n) => `${n.toFixed(1)}%`, targetLabel: "below 20%" },
    act: { station: "place-north", year: 2025, target: "stations" }, cta: "See lost time by station",
  },
  {
    line: ["Green"], where: "Green Line · C branch",
    a: "Find the Green-C slowdown",
    how: "Audit running times and speed restrictions in the shared central tunnel, where all four branches meet.",
    ev: "C-branch trips are 9.8% slower in the central subway, and every branch is slower in every zone.",
    meter: { label: "Change in C-branch downtown trip time vs 2023", min: -2, max: 12, v23: 0, v25: 9.8, target: 0, fmt: (n) => `${n > 0 ? "+" : ""}${n.toFixed(1)}%`, targetLabel: "back to 2023" },
    act: { line: "Green", target: "lines" }, cta: "Open the Green Line",
  },
  {
    line: ["Orange"], where: "Orange Line · weekends",
    a: "Bring Orange weekends up to weekdays",
    how: "Review weekend schedules and crew staffing so weekend riders aren’t left waiting.",
    ev: "Weekend waits are 43.9% longer than weekdays; in 2023 the gap was 8.2%.",
    meter: { label: "How much longer weekend waits are", min: 0, max: 50, v23: 8.2, v25: 43.9, target: 8.2, fmt: (n) => `${n.toFixed(1)}%`, targetLabel: "back toward 8%" },
    act: { line: "Orange", target: "lines" }, cta: "Open the Orange Line",
  },
  {
    line: ["Orange", "Red"], where: "All lines · monthly reporting",
    a: "Report consistency, not just averages",
    how: "Add service gaps and buffer time to a monthly scorecard, so dependability is tracked next to speed.",
    ev: "Orange service gaps doubled (4.3% → 8.4%); Red buffer time rose from 28.7% to 35.1% of the trip.",
    meter: { label: "Orange waits that were service gaps", min: 0, max: 10, v23: 4.3, v25: 8.4, target: 4.3, fmt: (n) => `${n.toFixed(1)}%`, targetLabel: "2023 level or lower" },
    act: { metric: "gaps", target: "cmp-gaps" }, cta: "See service gaps",
  },
];

const LIMITS = [
  { t: "Two snapshots, not cause and effect", b: "We show where to look. We can’t separate the track program from everything else that changed between 2023 and 2025." },
  { t: "Like-for-like platforms only", b: "Headways were recorded differently in the two years, so we kept only platforms measured the same way (58 stations in 2025, 67 in 2023)." },
  { t: "Six months, estimated waits", b: "January–June only. Waits are estimated from gaps between trains, not observed riders; gated data miss Green Line surface stops." },
];

function TrackMeter({ m, color }: { m: Meter; color: string }) {
  const pos = (v: number) => `${((v - m.min) / (m.max - m.min)) * 100}%`;
  return (
    <div className="meter" style={{ ["--c" as string]: color, ["--a" as string]: pos(m.v23), ["--b" as string]: pos(m.v25) }}>
      <p className="text-sm text-mute">{m.label}</p>
      <div className="meter-track" role="img" aria-label={`${m.label}: ${m.fmt(m.v23)} in 2023, ${m.fmt(m.v25)} in 2025; target ${m.targetLabel}.`}>
        <span className="meter-target" style={{ left: 0, width: pos(m.target) }} />
        <span className="meter-run" />
        <span className="meter-dot d23" style={{ left: pos(m.v23) }}><i>2023 · {m.fmt(m.v23)}</i></span>
        <span className="meter-dot d25" style={{ left: pos(m.v25) }}><i>2025 · {m.fmt(m.v25)}</i></span>
      </div>
      <p className="mt-9 text-sm"><span className="meter-key" /> Target: <b className="text-fog">{m.targetLabel}</b></p>
    </div>
  );
}

export function Ch8Findings() {
  const root = useRef<HTMLElement>(null);
  const { setMetric, setLine, setStation, setYear } = useStore();
  useGSAP(() => { const mm = revealChildren(root.current!); return () => mm.revert(); }, { scope: root });

  const go = (a: Act) => {
    if (a.metric) setMetric(a.metric);
    if (a.line) setLine(a.line);
    if (a.year) setYear(a.year);
    if (a.station) setStation(a.station);
    requestAnimationFrame(() => goTo(a.target));
  };

  return (
    <section id="findings" ref={root} className="mx-auto max-w-[110rem] scroll-mt-16 px-6 py-20 md:px-12 2xl:px-16">
      <ChapterHead n="12" kicker="Findings, recommendations and limits" title="Faster is done. Dependable is next.">
        Select a finding to jump back to the chart that proves it.
      </ChapterHead>

      <ol className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-rule bg-rule md:grid-cols-2">
        {FINDINGS.map((f) => (
          <li key={f.n} data-reveal className="bg-ink">
            <button onClick={() => go(f.act)} className="group flex h-full w-full flex-col p-8 text-left transition-colors hover:bg-ink-2">
              <span className="text-sm text-dim">Finding {f.n}</span>
              <span className="display mt-3 text-6xl">{f.big}</span>
              <span className="mt-4 text-xl font-semibold">{f.title}</span>
              <span className="mt-2 leading-relaxed text-mute">{f.body}</span>
              <span className="mt-6 text-sm font-semibold text-gold">{f.cta} <span className="inline-block transition-transform group-hover:-translate-y-0.5">↑</span></span>
            </button>
          </li>
        ))}
      </ol>

      <div data-reveal className="mt-28 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Service advisories · proposed</p>
          <h3 className="display mt-3 text-4xl sm:text-5xl">What we recommend</h3>
        </div>
        <p className="max-w-md text-mute">Four changes, each tied to the evidence and to a number the MBTA could track to know it worked.</p>
      </div>
      <ol className="mt-10 grid gap-6 xl:grid-cols-2">
        {RECS.map((r, i) => {
          const c = LINE_COLOR[r.line[0]];
          return (
            <li key={r.a} data-reveal className="advisory" style={{ ["--c" as string]: c }}>
              <div className="advisory-head">
                <span className="flex gap-1">{r.line.map((l) => <i key={l} style={{ background: LINE_COLOR[l] }} />)}</span>
                <span>Advisory {String(i + 1).padStart(2, "0")}</span>
                <span className="text-mute">· {r.where}</span>
                <span className="advisory-status">Proposed</span>
              </div>
              <div className="p-6 sm:p-7">
                <p className="display text-3xl leading-tight">{r.a}</p>
                <p className="mt-3 text-lg leading-relaxed text-[#D5D9DF]">{r.how}</p>
                {r.chips && (
                  <p className="mt-4 flex flex-wrap gap-2">
                    {r.chips.map((x) => <span key={x} className="chip"><b /> {x}</span>)}
                  </p>
                )}
                <div className="mt-6 grid gap-6 border-t border-rule pt-6 md:grid-cols-[1fr_1.2fr]">
                  <div>
                    <p className="eyebrow !text-[0.7rem]">Why</p>
                    <p className="mt-2 leading-relaxed text-mute">{r.ev}</p>
                    <button onClick={() => go(r.act)} className="mt-4 text-sm font-semibold text-gold hover:underline">{r.cta} ↑</button>
                  </div>
                  <TrackMeter m={r.meter} color={c} />
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div data-reveal className="mind-gap mt-24">
        <div className="mind-gap-edge" aria-hidden="true" />
        <div className="p-7 sm:p-9">
          <p className="eyebrow !text-[#F2C14E]">Caution</p>
          <h3 className="display mt-2 text-4xl sm:text-5xl">Mind the gap</h3>
          <p className="mt-2 text-lg text-mute">What this data can’t tell you, so nobody reads more into it than it holds.</p>
          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {LIMITS.map((l, i) => (
              <li key={l.t} className="mind-item">
                <span className="mind-num" aria-hidden="true">{i + 1}</span>
                <p className="text-lg font-semibold">{l.t}</p>
                <p className="mt-2 leading-relaxed text-[#D5D9DF]">{l.b}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div data-reveal className="mt-20 rounded-2xl border border-rule bg-ink-2 p-8">
        <p className="display text-3xl">See it for yourself</p>
        <p className="mt-2 text-mute">Every number on this ride comes from our notebook and appears in our Tableau dashboard.</p>
        <div className="mt-6"><ProjectLinks /></div>
      </div>
    </section>
  );
}
