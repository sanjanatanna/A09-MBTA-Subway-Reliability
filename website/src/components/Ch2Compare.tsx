"use client";
import { useRef } from "react";
import { useGSAP, revealChildren } from "@/lib/motion";
import { LINES, LINE_COLOR, LINE_TEXT, lineYear, type LineName } from "@/lib/data";
import { ChapterHead } from "./ui";
import { useStore, type Metric } from "./store";

type Spec = {
  id: Metric;
  title: string;
  unit: string;
  max: number;
  ticks: number[];
  get: (l: LineName, y: 2023 | 2025) => number;
  fmt: (v: number) => string;
  body: React.ReactNode;
};

const trip = (l: LineName, y: 2023 | 2025) => (100 * lineYear(l, y).matched_trip_min) / lineYear(l, 2023).matched_trip_min;

const SPECS: Spec[] = [
  {
    id: "wait",
    title: "Wait between trains",
    unit: "minutes",
    max: 14,
    ticks: [0, 4, 8, 12],
    get: (l, y) => lineYear(l, y).mean_wait_min,
    fmt: (v) => `${v.toFixed(1)} min`,
    body: (
      <>
        Red and Orange cut the average gap between trains by almost <b className="text-fog">40%</b>: Red from 13.2 to 8.0 minutes,
        Orange from 11.8 to 7.3. Blue fell 20%. Only the <b className="text-green-t">Green Line</b> moved the wrong way, 8.9 → 9.6.
      </>
    ),
  },
  {
    id: "trip",
    title: "Trip time (2023 = 100)",
    unit: "index",
    max: 120,
    ticks: [0, 40, 80, 120],
    get: trip,
    fmt: (v) => v.toFixed(0),
    body: (
      <>
        On station pairs with 100+ trips in both years, Red trips are <b className="text-fog">34% faster</b>, Orange 19%, Blue 11%.
        Every Green Line branch got slower: the line as a whole is <b className="text-red-t">6.5% slower</b>.
      </>
    ),
  },
  {
    id: "gaps",
    title: "Waits that were service gaps",
    unit: "% of waits",
    max: 25,
    ticks: [0, 5, 10, 15, 20, 25],
    get: (l, y) => lineYear(l, y).gap_pct,
    fmt: (v) => `${v.toFixed(1)}%`,
    body: (
      <>
        A service gap is a wait longer than 1.5× the typical wait for that route and hour. Faster is not steadier: Orange gaps almost{" "}
        <b className="text-red-t">doubled</b> (4.3% → 8.4%) and Red’s rose to 23.3%.
      </>
    ),
  },
  {
    id: "buffer",
    title: "Buffer time to be on time",
    unit: "% of a typical trip",
    max: 50,
    ticks: [0, 10, 20, 30, 40, 50],
    get: (l, y) => lineYear(l, y).buffer_pct,
    fmt: (v) => `${v.toFixed(1)}%`,
    body: (
      <>
        How much extra time a rider must allow to arrive on time 95% of the time. Blue and Orange became more predictable; Red’s
        buffer grew from 28.7% to <b className="text-red-t">35.1%</b> of the trip.
      </>
    ),
  },
];

const W = 640, H = 330, L = 96, R = 40, T = 40, ROW = 66;

export function Ch2Compare() {
  const root = useRef<HTMLElement>(null);
  const { metric, setMetric } = useStore();
  const spec = SPECS.find((s) => s.id === metric)!;
  const x = (v: number) => L + (v / spec.max) * (W - L - R);

  useGSAP(
    () => {
      const mm = revealChildren(root.current!);
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section id="compare" ref={root} className="mx-auto max-w-[110rem] scroll-mt-16 px-6 py-20 md:px-12 2xl:px-16">
      <ChapterHead n="06" kicker="Reliability, 2023 vs 2025" title="Speed came back on three lines. Steadiness did not." />

      <div className="mt-16 grid gap-12 md:grid-cols-[1.7fr_1fr]">
        {/* Sticky chart: the visual stays while the explanation changes beside it */}
        <figure className="self-start" aria-labelledby="cmp-cap">
          <div className="rounded-2xl border border-rule bg-ink-2 p-5">
            <div className="flex items-baseline justify-between">
              <p className="font-semibold">{spec.title}</p>
              <p className="text-sm text-mute">{spec.unit}</p>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="chart mt-2 w-full" role="img" aria-label={`${spec.title}: ${LINES.map((l) => `${l} ${spec.fmt(spec.get(l, 2023))} in 2023, ${spec.fmt(spec.get(l, 2025))} in 2025`).join("; ")}`}>
              {spec.ticks.map((t) => (
                <g key={t}>
                  <line x1={x(t)} x2={x(t)} y1={T - 10} y2={H - 30} stroke="#2B3038" />
                  <text x={x(t)} y={H - 8} textAnchor="middle" fontSize={13} fill="#6E7580">
                    {t}
                  </text>
                </g>
              ))}
              {spec.id === "trip" && <line x1={x(100)} x2={x(100)} y1={T - 10} y2={H - 30} stroke="#A3A9B2" strokeDasharray="4 4" />}
              {LINES.map((l, i) => {
                const a = x(spec.get(l, 2023)), b = x(spec.get(l, 2025));
                const y = T + 14 + i * ROW;
                const lo = Math.min(a, b);
                return (
                  <g key={l}>
                    <text x={0} y={y + 5} fontSize={15} fontWeight={600} fill={LINE_TEXT[l]}>
                      {l}
                    </text>
                    <rect y={y - 2} height={4} width={1} fill="#4A515C" className="motion-safe:transition-transform motion-safe:duration-700" style={{ transform: `translateX(${lo}px) scaleX(${Math.abs(b - a) || 1})`, transformBox: "view-box", transformOrigin: "0 0" }} />
                    <circle r={8} cy={y} cx={0} fill="#111317" stroke="#A3A9B2" strokeWidth={2.5} className="motion-safe:transition-transform motion-safe:duration-700" style={{ transform: `translateX(${a}px)` }} />
                    <circle r={10} cy={y} cx={0} fill={LINE_COLOR[l]} stroke="#EDEEF0" strokeWidth={2} className="motion-safe:transition-transform motion-safe:duration-700" style={{ transform: `translateX(${b}px)` }} />
                    <text y={y - 16} fontSize={13} fill="#EDEEF0" textAnchor="middle" className="motion-safe:transition-transform motion-safe:duration-700" style={{ transform: `translateX(${b}px)` }}>
                      {spec.fmt(spec.get(l, 2025))}
                    </text>
                  </g>
                );
              })}
            </svg>
            <figcaption id="cmp-cap" className="mt-3 flex gap-5 text-sm text-mute">
              <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full border-2 border-mute" /> 2023</span>
              <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-fog" /> 2025 (line colour)</span>
            </figcaption>
          </div>
        </figure>

        <ol className="space-y-3 self-center" aria-label="Pick a measure">
          {SPECS.map((s, i) => (
            <li key={s.id} id={`cmp-${s.id}`} data-step={s.id} className="scroll-mt-24">
              <button
                onClick={() => setMetric(s.id)}
                aria-pressed={metric === s.id}
                className={`side-card w-full text-left ${metric === s.id ? "on" : ""}`}
              >
                <p className="flex items-center gap-3 text-sm text-mute"><span className="step-num">{i + 1}</span> Measure {i + 1} of 4</p>
                <p className="display mt-2 text-2xl xl:text-3xl">{s.title}</p>
                {metric === s.id && <div className="side-body mt-3">{s.body}</div>}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
