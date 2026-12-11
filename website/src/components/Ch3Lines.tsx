"use client";
import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, revealChildren, MQ, stopOf } from "@/lib/motion";
import { HOURS, LINES, LINE_COLOR, LINE_TEXT, hourly, lineYear, type LineName } from "@/lib/data";
import { ChapterHead, Delta, LinePicker } from "./ui";
import { useStore } from "./store";

const W = 640, H = 300, L = 40, R = 16, T = 16, B = 34, MAX = 14;
const hx = (h: number) => L + ((h - 5) / 19) * (W - L - R);
const hy = (v: number) => T + (1 - v / MAX) * (H - T - B);
const pts = (line: LineName, y: 2023 | 2025) => hourly(line, y).map((r) => `${hx(r.service_hour).toFixed(1)},${hy(r.mean_wait_min).toFixed(1)}`).join(" ");
const hourLabel = (h: number) => (h === 24 ? "12a" : h === 12 ? "12p" : h > 12 ? `${h - 12}p` : `${h}a`);

/* Diverging scale for the heatmap: minutes saved (blue) or lost (orange) vs 2023, with the number printed in every cell. */
function cellColor(d: number) {
  const t = Math.min(Math.abs(d) / 6, 1);
  return d < 0 ? `rgba(110,155,255,${0.12 + t * 0.7})` : `rgba(255,140,60,${0.12 + t * 0.75})`;
}

export function Ch3Lines() {
  const root = useRef<HTMLElement>(null);
  const { line, setLine } = useStore();
  const a = lineYear(line, 2023), b = lineYear(line, 2025);

  useGSAP(
    () => {
      const mm = revealChildren(root.current!);
      mm.add(MQ.motion, () => {
        const cells = gsap.utils.toArray<SVGRectElement>(".hm-cell", root.current);
        gsap.set(cells, { opacity: 0 });
        ScrollTrigger.create({
          scroller: stopOf(root.current),
          trigger: ".heatmap",
          start: "top 75%",
          once: true,
          onEnter: () => gsap.to(cells, { opacity: 1, duration: 0.5, stagger: { each: 0.012, from: "start", grid: [4, 20], axis: "x" } }),
        });
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  // Redraw the 2025 line whenever the line changes
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const p = root.current!.querySelector<SVGPolylineElement>(".hr-2025");
        if (!p) return;
        const len = p.getTotalLength();
        gsap.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.1, ease: "power2.out" });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [line] }
  );

  const rows: [string, number, number, string, boolean][] = [
    ["Wait between trains", a.mean_wait_min, b.mean_wait_min, "min", true],
    ["Wait a rider actually experiences", a.expected_wait_min, b.expected_wait_min, "min", true],
    ["Share of that wait from uneven spacing", a.extra_wait_share_pct, b.extra_wait_share_pct, "%", true],
    ["Weekend wait vs weekday", a.weekend_pct_longer, b.weekend_pct_longer, "% longer", true],
    ["Daily gated entries", a.daily_entries, b.daily_entries, "", false],
  ];

  return (
    <section id="lines" ref={root} className="scroll-mt-16 border-y border-rule bg-ink-2 py-20">
      <div className="mx-auto max-w-[110rem] px-6 md:px-12 2xl:px-16">
        <ChapterHead n="07" kicker="Four lines, four stories" title="The Green Line was slower at every hour of the day.">
          Pick a line. The chart redraws its weekday wait by hour; the shaded bands are the 7–9 a.m. and 4–6 p.m. rush.
        </ChapterHead>

        <div data-reveal className="mt-12">
          <LinePicker value={line} onChange={setLine} lines={LINES} label="Choose a subway line" />
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1.7fr_1fr]">
          <figure data-reveal className="rounded-2xl border border-rule bg-ink p-5">
            <p className="font-semibold">
              <span style={{ color: LINE_TEXT[line] }}>{line} Line</span> · weekday mean wait by hour, minutes
            </p>
            <svg viewBox={`0 0 ${W} ${H}`} className="chart mt-3 w-full" role="img" aria-label={`${line} Line weekday mean wait by hour. 2023 ranged ${Math.min(...hourly(line, 2023).map((r) => r.mean_wait_min))} to ${Math.max(...hourly(line, 2023).map((r) => r.mean_wait_min))} minutes; 2025 ranged ${Math.min(...hourly(line, 2025).map((r) => r.mean_wait_min))} to ${Math.max(...hourly(line, 2025).map((r) => r.mean_wait_min))} minutes.`}>
              {[[7, 9], [16, 18]].map(([s, e]) => (
                <rect key={s} x={hx(s)} y={T} width={hx(e) - hx(s)} height={H - T - B} fill="#EDEEF0" opacity={0.05} />
              ))}
              {[0, 4, 8, 12].map((v) => (
                <g key={v}>
                  <line x1={L} x2={W - R} y1={hy(v)} y2={hy(v)} stroke="#2B3038" />
                  <text x={L - 8} y={hy(v) + 4} fontSize={12} textAnchor="end" fill="#6E7580">{v}</text>
                </g>
              ))}
              {[6, 9, 12, 15, 18, 21, 24].map((h) => (
                <text key={h} x={hx(h)} y={H - 10} fontSize={12} textAnchor="middle" fill="#6E7580">{hourLabel(h)}</text>
              ))}
              <polyline points={pts(line, 2023)} fill="none" stroke="#7D848F" strokeWidth={2} strokeDasharray="5 5" />
              <polyline key={line} className="hr-2025" points={pts(line, 2025)} fill="none" stroke={LINE_COLOR[line]} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
              <text x={W - R} y={hy(hourly(line, 2023).at(-1)!.mean_wait_min) + (hourly(line, 2023).at(-1)!.mean_wait_min >= hourly(line, 2025).at(-1)!.mean_wait_min ? -10 : 20)} fontSize={12} textAnchor="end" fill="#A3A9B2">2023</text>
              <text x={W - R} y={hy(hourly(line, 2025).at(-1)!.mean_wait_min) + (hourly(line, 2025).at(-1)!.mean_wait_min > hourly(line, 2023).at(-1)!.mean_wait_min ? -10 : 20)} fontSize={12} textAnchor="end" fontWeight={700} fill={LINE_TEXT[line]}>2025</text>
            </svg>
          </figure>

          <div data-reveal>
            <table className="w-full text-sm tabular-nums">
              <caption className="sr-only">{line} Line metrics, 2023 and 2025</caption>
              <thead>
                <tr className="border-b border-rule text-left text-dim">
                  <th className="py-2 font-normal">Metric</th>
                  <th className="py-2 pl-4 text-right whitespace-nowrap font-normal">2023</th>
                  <th className="py-2 pl-4 text-right whitespace-nowrap font-normal">2025</th>
                  <th className="py-2 pl-4 text-right whitespace-nowrap font-normal">Change</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([name, v23, v25, unit, lowerBetter]) => (
                  <tr key={name} className="border-b border-rule/60">
                    <td className="py-3 pr-2">{name}</td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap text-mute">{unit === "" ? v23.toLocaleString() : v23.toFixed(unit === "min" ? 2 : 1)}</td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap font-semibold">{unit === "" ? v25.toLocaleString() : v25.toFixed(unit === "min" ? 2 : 1)}</td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap">
                      {lowerBetter ? (
                        unit === "min" ? <Delta v={(100 * (v25 - v23)) / v23} /> : <Delta v={v25 - v23} unit=" pts" />
                      ) : (
                        <span className="text-mute">{(((v25 - v23) / v23) * 100).toFixed(1)}%</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-sm leading-relaxed text-mute">
              “Experienced” wait is what a rider arriving at a random moment waits, given the real gaps between trains. The part above an
              evenly spaced service is the cost of bunching.
            </p>
          </div>
        </div>

        {/* Heatmap: every line × hour, change in minutes vs 2023 */}
        <figure className="heatmap mt-20" data-reveal>
          <p className="font-semibold">Change in weekday wait vs 2023, minutes, by hour</p>
          <p className="mt-1 text-sm text-mute">Blue cells: shorter waits. Orange cells: longer. Click a row to switch line.</p>
          <div className="mt-5 overflow-x-auto">
            <svg viewBox="0 0 980 230" className="chart min-w-[760px] w-full" role="img" aria-label="Heatmap of change in weekday wait by hour and line. Red and Orange are shorter at every hour; Green is longer at every hour.">
              {HOURS.map((h, j) => (
                <text key={h} x={110 + j * 43 + 20} y={14} fontSize={12} textAnchor="middle" fill="#6E7580">{hourLabel(h)}</text>
              ))}
              {LINES.map((l, i) => {
                const h23 = hourly(l, 2023), h25 = hourly(l, 2025);
                return (
                  <g key={l} onClick={() => setLine(l)} className="cursor-pointer" opacity={line === l ? 1 : 0.75}>
                    <text x={0} y={24 + i * 50 + 30} fontSize={15} fontWeight={600} fill={LINE_TEXT[l]}>{l}</text>
                    {line === l && <rect x={104} y={24 + i * 50 + 2} width={20 * 43 + 4} height={46} fill="none" stroke="#EDEEF0" strokeWidth={1.5} rx={4} />}
                    {HOURS.map((h, j) => {
                      const v23 = h23.find((r) => r.service_hour === h)?.mean_wait_min;
                      const v25 = h25.find((r) => r.service_hour === h)?.mean_wait_min;
                      if (v23 == null || v25 == null) return null;
                      const dlt = v25 - v23;
                      return (
                        <g key={h}>
                          <rect className="hm-cell" x={110 + j * 43} y={24 + i * 50 + 6} width={40} height={38} rx={3} fill={cellColor(dlt)}>
                            <title>{`${l} ${hourLabel(h)}: ${v23.toFixed(1)} → ${v25.toFixed(1)} min (${dlt > 0 ? "+" : ""}${dlt.toFixed(1)})`}</title>
                          </rect>
                          <text x={110 + j * 43 + 20} y={24 + i * 50 + 30} fontSize={11} textAnchor="middle" fill="#EDEEF0" pointerEvents="none">
                            {dlt > 0 ? "+" : ""}{dlt.toFixed(1)}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </svg>
          </div>
        </figure>
      </div>
    </section>
  );
}
