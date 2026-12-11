"use client";
import { useMemo, useRef, useState } from "react";
import { useGSAP, revealChildren } from "@/lib/motion";
import { BRANCHES, ZONES, LINE_COLOR, LINE_TEXT, linesOf, lossTotal, stationById, stationColor, stationRoutes, stations, zones } from "@/lib/data";
import { ChapterHead } from "./ui";
import { useStore } from "./store";
import { CountUp } from "./CountUp";

const W = 640, H = 420, L = 56, R = 20, T = 20, B = 46, XMAX = 12000, YMAX = 2;
const sx = (v: number) => L + (v / XMAX) * (W - L - R);
const sy = (v: number) => T + (1 - v / YMAX) * (H - T - B);

/* Hand-placed labels for the ringed stations (several sit almost on top of each other). */
const LBL: Record<string, { dx: number; dy: number; a: "start" | "end" | "middle"; t: string } | null> = {
  "place-haecl": { dx: 16, dy: -10, a: "start", t: "Haymarket" },
  "place-north": { dx: -4, dy: -18, a: "end", t: "North Station" },
  "place-coecl": { dx: 16, dy: 16, a: "start", t: "Copley · Park Street" },
  "place-pktrm": null,
  "place-gover": { dx: -40, dy: -24, a: "middle", t: "Gov’t Center · Hynes · Kenmore · JFK/UMass" },
  "place-hymnl": null,
  "place-kencl": null,
  "place-jfk": null,
};

const STEPS = [
  { t: "Each dot is a station", b: "Across: daily riders. Up: the extra minutes each rider waits because trains arrive unevenly. Red, Orange and Blue stations cluster low: under a minute." },
  { t: "Green Line stations sit higher", b: "Add the Green Line and the cloud lifts: most Green stops cost riders 1.1–1.7 extra minutes, the highest of any line." },
  { t: "Busy and slow: where to act", b: "Stations above average on both riders and extra wait get a gold ring. Eight stations qualify, and seven of them serve the Green Line: North Station, Haymarket, Copley, Park Street, Government Center, Hynes and Kenmore. JFK/UMass on the Red Line is the eighth." },
  { t: "Your station", b: "The station you picked in chapter 4 is labelled. Click any dot to choose another; the route breakdown below follows it." },
];

export function Ch5Impact() {
  const root = useRef<HTMLElement>(null);
  const [stage, setStage] = useState(0);
  const { station, setStation } = useStore();
  const pts = stations(2025);
  const avgX = useMemo(() => pts.reduce((a, s) => a + s.daily_entries, 0) / pts.length, [pts]);
  const avgY = useMemo(() => pts.reduce((a, s) => a + s.extra_wait_min, 0) / pts.length, [pts]);
  const sel = stationById(station, 2025);
  const routes = stationRoutes(station, 2025).sort((a, b) => b.extra_wait_min - a.extra_wait_min);
  const routes23 = stationRoutes(station, 2023);

  useGSAP(
    () => {
      const mm = revealChildren(root.current!);
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section id="impact" ref={root} className="scroll-mt-16 border-y border-rule bg-ink-2 py-20">
      <div className="mx-auto max-w-[110rem] px-6 md:px-12 2xl:px-16">
        <ChapterHead n="09" kicker="Stations, branches, routes and riders" title="Busy downtown stops carry the cost of bunching." />

        <div className="mt-16 grid gap-12 md:grid-cols-[1.7fr_1fr]">
          <figure className="self-start">
            <div className="rounded-2xl border border-rule bg-ink p-5">
              <p className="font-semibold">Daily riders vs extra wait per rider, 2025</p>
              <svg viewBox={`0 0 ${W} ${H}`} className="chart mt-2 w-full" role="group" aria-label="Scatterplot of 58 stations: daily riders against extra wait per rider in 2025">
                {[0, 0.5, 1, 1.5, 2].map((v) => (
                  <g key={v}>
                    <line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="#2B3038" />
                    <text x={L - 8} y={sy(v) + 4} fontSize={12} textAnchor="end" fill="#6E7580">{v.toFixed(1)}</text>
                  </g>
                ))}
                {[0, 3000, 6000, 9000, 12000].map((v) => (
                  <text key={v} x={sx(v)} y={H - 22} fontSize={12} textAnchor="middle" fill="#6E7580">{v === 0 ? "0" : `${v / 1000}K`}</text>
                ))}
                <text x={W - R} y={H - 4} fontSize={12} textAnchor="end" fill="#A3A9B2">daily riders →</text>
                <text x={L} y={12} fontSize={12} fill="#A3A9B2">↑ extra wait, min</text>
                <g style={{ opacity: stage >= 2 ? 1 : 0 }} className="motion-safe:transition-opacity motion-safe:duration-700">
                  <line x1={sx(avgX)} x2={sx(avgX)} y1={T} y2={H - B} stroke="#F2C14E" strokeDasharray="4 5" opacity={0.6} />
                  <line x1={L} x2={W - R} y1={sy(avgY)} y2={sy(avgY)} stroke="#F2C14E" strokeDasharray="4 5" opacity={0.6} />
                  <text x={W - R} y={sy(avgY) - 8} fontSize={12} textAnchor="end" fill="#F2C14E">above average on both →</text>
                </g>
                {pts.map((s) => {
                  const isGreen = linesOf(s).includes("Green");
                  const show = stage >= 1 || !isGreen;
                  const pri = s.daily_entries > avgX && s.extra_wait_min > avgY;
                  const on = s.station === station;
                  return (
                    <g key={s.station} style={{ opacity: show ? 1 : 0, transform: show ? "none" : "translateY(14px)" }} className="motion-safe:transition-all motion-safe:duration-700">
                      {stage >= 2 && pri && <circle cx={sx(s.daily_entries)} cy={sy(s.extra_wait_min)} r={12} fill="none" stroke="#F2C14E" strokeWidth={2.5} />}
                      <circle
                        cx={sx(s.daily_entries)}
                        cy={sy(s.extra_wait_min)}
                        r={on && stage >= 3 ? 8 : 6}
                        fill={stationColor(s)}
                        stroke={on && stage >= 3 ? "#FFFFFF" : "#111317"}
                        strokeWidth={on && stage >= 3 ? 3 : 1.5}
                        className="cursor-pointer"
                        tabIndex={show ? 0 : -1}
                        role="button"
                        aria-label={`${s.station_name}: ${s.daily_entries.toLocaleString()} riders, ${s.extra_wait_min} extra minutes`}
                        onClick={() => setStation(s.station)}
                        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setStation(s.station)}
                      >
                        <title>{`${s.station_name} · ${s.daily_entries.toLocaleString()} riders · ${s.extra_wait_min} min extra`}</title>
                      </circle>
                      {(() => {
                        const auto = { dx: s.daily_entries > 9000 ? -14 : 14, dy: -12, a: (s.daily_entries > 9000 ? "end" : "start") as "start" | "end", t: s.station_name };
                        const ringed = stage >= 2 && pri ? (s.station in LBL ? LBL[s.station] : auto) : null;
                        const use = ringed ?? (on && stage >= 3 ? auto : null);
                        if (!use) return null;
                        return (
                          <text x={sx(s.daily_entries) + use.dx} y={sy(s.extra_wait_min) + use.dy} textAnchor={use.a} fontSize={use.t.length > 24 ? 11 : 12} fontWeight={700} fill={on && stage >= 3 ? "#FFFFFF" : "#D5D8DC"} pointerEvents="none" stroke="#111317" strokeWidth={3} paintOrder="stroke">
                            {use.t}
                          </text>
                        );
                      })()}
                    </g>
                  );
                })}
              </svg>
              <p className="mt-2 flex flex-wrap gap-4 text-xs text-mute">
                {(["Red", "Orange", "Blue", "Green"] as const).map((l) => (
                  <span key={l} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: LINE_COLOR[l] }} />{l}</span>
                ))}
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#9AA3AE]" />Two lines</span>
              </p>
            </div>
          </figure>

          <ol className="space-y-3 self-center" aria-label="Walk through the chart">
            {STEPS.map((s, i) => (
              <li key={s.t} data-sstep={i}>
                <button onClick={() => setStage(i)} aria-pressed={stage === i} className={`side-card w-full text-left ${stage === i ? "on" : ""}`}>
                  <p className="flex items-center gap-3 text-sm text-mute"><span className="step-num">{i + 1}</span> Step {i + 1} of 4</p>
                  <p className="display mt-2 text-2xl xl:text-3xl">{s.t}</p>
                  {stage === i && <p className="side-body mt-3">{s.b}</p>}
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-24 grid gap-10 lg:grid-cols-2">
          {/* Routes through the selected station */}
          <div data-reveal className="rounded-2xl border border-rule bg-ink p-6">
            <p className="eyebrow">Route view · 2025</p>
            <p className="display mt-2 text-2xl">{sel?.station_name ?? "Pick a station"}: extra wait by route</p>
            <ul className="mt-6 space-y-3">
              {routes.map((r) => {
                const old = routes23.find((o) => o.route_id === r.route_id);
                return (
                  <li key={r.route_id} className="grid grid-cols-[5.5rem_1fr_6rem] items-center gap-3 text-sm">
                    <span style={{ color: LINE_TEXT[r.line] }} className="font-semibold">{r.route_id}</span>
                    <span className="h-3 rounded-sm" style={{ width: `${(r.extra_wait_min / 2.5) * 100}%`, background: LINE_COLOR[r.line] }} />
                    <span className="text-right tabular-nums">{r.extra_wait_min.toFixed(2)} min{old && <span className="block text-xs text-dim">{old.extra_wait_min.toFixed(2)} in 2023</span>}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-5 text-xs text-mute">Extra minutes a rider waits for that route at this station, caused by uneven spacing.</p>
          </div>

          {/* Green Line branches × track zone */}
          <div data-reveal className="rounded-2xl border border-rule bg-ink p-6">
            <p className="eyebrow">Branch view · trip-time change 2023 → 2025</p>
            <p className="display mt-2 text-2xl">Every Green branch slowed, in every zone</p>
            <table className="mt-6 w-full text-sm">
              <thead>
                <tr className="text-left text-dim">
                  <th className="pb-2 font-normal">Branch</th>
                  {ZONES.map((z) => <th key={z} className="pb-2 text-right font-normal">{z}</th>)}
                </tr>
              </thead>
              <tbody>
                {BRANCHES.map((b) => (
                  <tr key={b} className="border-t border-rule/60">
                    <td className="py-3 font-semibold text-green-t">{b}</td>
                    {ZONES.map((z) => {
                      const c = zones.find((r) => r.branch === b && r.zone === z)!;
                      return (
                        <td key={z} className="py-2 text-right">
                          <span className="inline-block rounded px-2 py-1 font-semibold tabular-nums" style={{ background: `rgba(255,140,60,${0.1 + c.pct_change / 14})` }}>+{c.pct_change.toFixed(1)}%</span>
                          <span className="block text-xs text-dim">{c.segments} segments</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-xs text-mute">Central subway: Kenmore to Lechmere, where branches share track. Change in summed segment medians.</p>
          </div>
        </div>

        <div data-reveal className="mt-16 grid items-end gap-8 border-t border-rule pt-12 md:grid-cols-[auto_1fr]">
          <CountUp value={lossTotal(2025)} format={(n) => Math.round(n).toLocaleString()} className="display text-7xl" />
          <p className="max-w-xl text-mute">
            rider-hours lost a day to uneven spacing across the 58 stations we can compare in 2025, the same as about{" "}
            <b className="text-fog">{Math.round(lossTotal(2025) / 24)}</b> people waiting around the clock. 2023 covers 67 stations ({Math.round(lossTotal(2023)).toLocaleString()} hours), so totals aren’t directly comparable.
          </p>
        </div>
      </div>
    </section>
  );
}
