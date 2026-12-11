"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  LINES, BRANCHES, ZONES, HOURS, hourly, lineYear, score, stations, linesOf, zones, fmt,
  type LineName, type Year, type Station,
} from "@/lib/data";
import raw from "@/data/mbta.json";

/* A faithful copy of the team's Tableau workbook (A09-MBTA-Dashboard): the same two dashboards, layout,
   titles, colours, quick filters and page buttons, drawn from the same extract, with the workbook's actions:
   · "Focus on a line" (both pages, on select): clicking any mark sets Show line to that line, which filters
     the whole dashboard; clicking it again or clicking empty space sets it back to All lines.
   · "Highlight on hover (overview)": hovering a mark on page 1 highlights that line in every chart except
     the KPI tiles.
   · "Highlight 1/2" (page 2, on select): clicking a station in Top stations or the scatterplot highlights it
     across the page.
   Marks animate to their new places when the filter changes, as Tableau's animations do. */

/* Values below are read from the workbook itself: fixed 1440 × 900 dashboards, zone positions, palette and fonts. */
const W = 1440, H = 900;
const C = { rule: "#33425A", text: "#F8FAFC", slate: "#64748B", ref: "#94A3B8", better: "#93C5FD", worse: "#FCA5A5", gold: "#FBBF24" };
const COL: Record<LineName, string> = { Red: "#EF4444", Orange: "#F59E0B", Blue: "#3B82F6", Green: "#10B981" };

/* The workbook's parameters (p_line, p_metric, p_year) are shared by both dashboards, so they live outside
   any one component: setting Show line on one page carries over to the other. */
type Params = { dd: LineName | "All"; metric: Metric; year: Year };
let params: Params = { dd: "All", metric: "wait", year: 2025 };
const subs = new Set<() => void>();
const setParams = (p: Partial<Params>) => { params = { ...params, ...p }; subs.forEach((f) => f()); };
const useParams = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => params, () => params);
type SR = { line: LineName; year: Year; extra_wait_min: number; station: string; station_name: string; route_id: string };
const SRS = (raw as unknown as { sr: SR[] }).sr;

/* Geometry goes through CSS so the browser can animate it between filter states. */
const R = (x: number, y: number, w: number, h: number) => ({ x, y, width: Math.max(0, w), height: Math.max(0, h) } as React.CSSProperties);
const Ci = (cx: number, cy: number, r: number) => ({ cx, cy, r } as React.CSSProperties);
const T = (x: number, y: number): React.CSSProperties => ({ transform: `translate(${x}px, ${y}px)` });
const P = (d: string) => ({ d: `path("${d}")` } as React.CSSProperties);

const nice = (max: number) => { const s = [1, 2, 2.5, 5, 10]; const p = 10 ** Math.floor(Math.log10(max)); for (const m of s) if (m * p >= max) return m * p; return 10 * p; };
const ticks = (lo: number, hi: number, n = 6) => { const st = nice((hi - lo) / n); const out = []; for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi + 1e-9; v += st) out.push(+v.toFixed(6)); return out; };
const hr12 = (h: number) => `${h % 12 || 12} ${h < 12 || h === 24 ? "a.m." : "p.m."}`;

type Ctx = {
  dd: LineName | "All";
  focus: (l: LineName) => void;
  clear: () => void;
  hov: LineName | null;
  setHov: (l: LineName | null) => void;
  st: string | null;
  pickSt: (id: string) => void;
  tipAt: (e: React.MouseEvent, rows: [string, string][]) => void;
  hide: () => void;
};
const linesFor = (c: Ctx) => LINES.filter((l) => c.dd === "All" || c.dd === l);
const dimHov = (c: Ctx, l: LineName) => (c.hov && c.hov !== l ? 0.22 : 1);
/** Hover + click handlers shared by every line mark (page 1 also highlights on hover). */
const lineMark = (c: Ctx, l: LineName, rows: () => [string, string][]) => ({
  className: "tb-m tb-mark",
  onClick: () => c.focus(l),
  onMouseEnter: () => c.setHov(l),
  onMouseMove: (e: React.MouseEvent) => c.tipAt(e, rows()),
  onMouseLeave: () => { c.setHov(null); c.hide(); },
});

/** A worksheet zone. Title sizes are the workbook's point sizes (14 pt unless given), drawn at 96/72 px per pt. */
function Panel({ x, y, w, h, title, sub, size = 14, children }: { x: number; y: number; w: number; h: number; title: React.ReactNode; sub?: React.ReactNode; size?: number; children: React.ReactNode }) {
  return (
    <div className="tb-panel" style={{ left: x, top: y, width: w, height: h }}>
      <p className="tb-ptitle" style={{ fontSize: size * 1.333 }}>{title}</p>
      {sub && <p className="tb-psub" style={{ fontSize: (size >= 14 ? 11 : 10) * 1.333 }}>{sub}</p>}
      <div className="tb-body">{children}</div>
    </div>
  );
}
const Bg = ({ w, h, clear }: { w: number; h: number; clear: () => void }) => <rect x={0} y={0} width={w} height={h} fill="transparent" onClick={clear} />;

function Select<V extends string | number>({ x, label, value, options, onChange }: { x: number; label: string; value: V; options: [V, string][]; onChange: (v: V) => void }) {
  return (
    <label className="tb-select" style={{ left: x }}>
      <span>{label}</span>
      <select value={String(value)} onChange={(e) => onChange(options.find((o) => String(o[0]) === e.target.value)![0])}>
        {options.map(([v, t]) => <option key={String(v)} value={String(v)}>{t}</option>)}
      </select>
    </label>
  );
}
const LINE_OPTS: [LineName | "All", string][] = [["All", "All lines"], ...LINES.map((l) => [l, l] as [LineName, string])];

/* ================================================================ */
export function TableauDash({ page, onNav }: { page: 1 | 2; onNav: (p: 1 | 2) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.8);
  const { dd, metric, year } = useParams();
  const setDd = (v: LineName | "All") => setParams({ dd: v });
  const [hov, setHov] = useState<LineName | null>(null);
  const [st, setSt] = useState<string | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; rows: [string, string][] } | null>(null);
  // Fit the whole 1440 × 900 dashboard into the space available, like Tableau's fixed-size layout scaled to the window.
  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width < 900 ? Math.max(0.55, e.contentRect.width / W) : Math.min(e.contentRect.width / W, e.contentRect.height / H)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const clear = () => { setDd("All"); setSt(null); setHov(null); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setParams({ dd: "All" }); setSt(null); } };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);
  const ctx: Ctx = {
    dd, hov: page === 1 ? hov : null, st,
    focus: (l) => { setDd(params.dd === l ? "All" : l); setHov(null); },
    clear,
    setHov,
    pickSt: (id) => setSt((cur) => (cur === id ? null : id)),
    tipAt: (e, rows) => { const r = wrap.current!.getBoundingClientRect(); setTip({ x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale, rows }); },
    hide: () => setTip(null),
  };

  return (
    <div ref={box} className="tb-fit">
      <div ref={wrap} className="tb-wrap" style={{ width: W * scale, height: H * scale }}>
        <div className="tb" style={{ width: W, height: H, transform: `scale(${scale})` }} onMouseLeave={() => { setTip(null); setHov(null); }}>
          <div className="tb-page">
            {page === 1 ? (
              <>
                <div className="tb-head" style={{ width: 923, height: 125 }}>
                  <h2 className="tb-title">Trains got faster on 3 lines. Green got slower.</h2>
                  <p className="tb-sub"><b>▸</b> Jan–Jun 2023 vs 2025 · Waits fell 20–39% on Red, Orange and Blue, and trips sped up. On Green, both got worse.</p>
                </div>
                <button className="tb-btn" style={{ left: 925, width: 143 }} onClick={() => onNav(2)}>Where to act  →</button>
                <Select x={1072} label="Show line" value={dd} options={LINE_OPTS} onChange={setDd} />
                <Select x={1257} label="Compare by" value={metric} options={METRIC_OPTS} onChange={(m) => setParams({ metric: m })} />
                <KpisOne {...ctx} />
                <BarsByYear {...ctx} metric={metric} />
                <HourMultiples {...ctx} />
                <TripChange {...ctx} />
                <Swing {...ctx} />
              </>
            ) : (
              <>
                <div className="tb-head" style={{ width: 920, height: 100 }}>
                  <h2 className="tb-title p2">Downtown hubs lose the most rider time</h2>
                  <p className="tb-sub p2"><b>▸ Jan–Jun 2023 vs 2025 · Bunching’s share of wait rose on all four lines. North Station loses the most rider time: 242 rider-hours a day in 2025.</b></p>
                </div>
                <button className="tb-btn" style={{ left: 947, width: 121 }} onClick={() => onNav(1)}>←  Overview</button>
                <Select x={1072} label="Show line" value={dd} options={LINE_OPTS} onChange={setDd} />
                <Select x={1257} label="Year (stations & routes)" value={year} options={[[2025, "2025"], [2023, "2023"]]} onChange={(y) => setParams({ year: y })} />
                <KpisTwo {...ctx} />
                <TopTen {...ctx} year={year} />
                <Scatter {...ctx} year={year} />
                <Heat {...ctx} />
                <Downtown {...ctx} year={year} />
              </>
            )}
          </div>
          {tip && (
            <div className="tb-tip" style={{ left: Math.min(tip.x + 14, W - 260), top: Math.min(tip.y + 14, H - 120) }}>
              {tip.rows.map(([k, v], i) => (i === 0 && k === "" ? <p key={i} className="tb-tip-h">{v}</p> : <p key={i}><span>{k}{k && ": "}</span><b>{v}</b></p>))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- KPI tiles: clicking one focuses its line ---------------- */
function Kpi({ c, i, l, label, big, unit, from, delta, good, compact }: { c: Ctx; i: number; l: LineName; label: string; big: string; unit?: string; from: string; delta: string; good: boolean; compact?: boolean }) {
  return (
    <button className={`tb-kpi${compact ? " compact" : ""}${c.dd === l ? " on" : ""}`} style={compact ? { left: [8, 368, 727, 1087][i], top: 106, width: 351, height: 62, borderLeftColor: COL[l] } : { left: [12, 370, 728, 1086][i], top: 132, width: 342, height: 96, borderLeftColor: COL[l] }}
      onClick={() => c.focus(l)} onMouseMove={(e) => c.tipAt(e, [["", `${l} Line`], ["", "Click to focus every chart on this line · click again to show all lines"]])} onMouseLeave={c.hide}>
      <p className="tb-kpi-h"><b style={{ color: COL[l] }}>{l.toUpperCase()} LINE</b> {label}</p>
      {compact ? (
        <p className="tb-kpi-f"><span className="tb-kpi-v">{big}</span> {from} <b style={{ color: good ? C.better : C.worse }}>{delta}</b></p>
      ) : (
        <>
          <p className="tb-kpi-v">{big}{unit && <small> {unit}</small>}</p>
          <p className="tb-kpi-f">{from} <b style={{ color: good ? C.better : C.worse }}>{delta}</b></p>
        </>
      )}
    </button>
  );
}
function KpisOne(c: Ctx) {
  return <>{LINES.map((l, i) => {
    const a = lineYear(l, 2023).mean_wait_min, b = lineYear(l, 2025).mean_wait_min, ch = ((b - a) / a) * 100;
    return <Kpi key={l} c={c} i={i} l={l} label="avg wait between trains, 2025" big={b.toFixed(1)} unit="min" from={`from ${a.toFixed(1)} min in 2023`} delta={`${ch < 0 ? "▼" : "▲"} ${Math.abs(ch).toFixed(1)}% · ${ch < 0 ? "better" : "worse"}`} good={ch < 0} />;
  })}</>;
}
function KpisTwo(c: Ctx) {
  return <>{LINES.map((l, i) => {
    const a = lineYear(l, 2023).extra_wait_share_pct, b = lineYear(l, 2025).extra_wait_share_pct, d = b - a;
    return <Kpi key={l} c={c} i={i} l={l} label="share of wait from bunching, 2025" big={`${b.toFixed(1)}%`} from={`from ${a.toFixed(1)}% in 2023`} delta={`${d > 0 ? "▲" : "▼"} ${Math.abs(d).toFixed(1)} pts · ${d > 0 ? "worse" : "better"}`} good={d <= 0} compact />;
  })}</>;
}
const Suffix = ({ c }: { c: Ctx }) => <span style={{ color: C.better }}>{c.dd === "All" ? "All lines" : c.dd}</span>;

/* ---------------- Page 1 ---------------- */
type Metric = "wait" | "gaps" | "bunch" | "buffer";
const METRIC_OPTS: [Metric, string][] = [["wait", "Average wait (min)"], ["gaps", "Service gaps (% of waits)"], ["bunch", "Bunching share of wait (%)"], ["buffer", "Extra time to be on time (%)"]];
const metricVal = (m: Metric, l: LineName, y: Year) => { const r = lineYear(l, y); return m === "wait" ? r.mean_wait_min : m === "gaps" ? r.gap_pct : m === "bunch" ? r.extra_wait_share_pct : r.buffer_pct; };
const METRIC_TITLE: Record<Metric, string> = {
  wait: "Trains came more often, except on Green",
  gaps: "Long gaps grew on Red and Orange",
  bunch: "Bunching grew on every line",
  buffer: "Extra time needed rose on Red and Green",
};
const METRIC_SUB: Record<Metric, string> = {
  wait: "Avg minutes between trains · lower is better · slate = 2023 · colour = 2025",
  gaps: "% of waits that were service gaps · lower is better · slate = 2023 · colour = 2025",
  bunch: "% of wait caused by bunching · lower is better · slate = 2023 · colour = 2025",
  buffer: "% extra time to be on time · lower is better · slate = 2023 · colour = 2025",
};

function BarsByYear(c: Ctx & { metric: Metric }) {
  const { metric } = c;
  const ls = linesFor(c);
  const vals = ls.flatMap((l) => [metricVal(metric, l, 2023), metricVal(metric, l, 2025)]);
  const all = LINES.flatMap((l) => [metricVal(metric, l, 2023), metricVal(metric, l, 2025)]);
  const avg = all.reduce((a, b) => a + b, 0) / all.length;
  const step = nice(Math.max(...vals, avg) / 7), max = Math.ceil((Math.max(...vals, avg) * 1.03) / step) * step;
  const L = 100, RR = 20, PW = 690 - L - RR, top = 4, bottom = 230, rowH = (bottom - top) / (ls.length * 2);
  const x = (v: number) => L + (v / max) * PW;
  const unit = metric === "wait" ? " min" : "%";
  return (
    <Panel x={12} y={245} w={690} h={300} size={16} title={METRIC_TITLE[metric]} sub={METRIC_SUB[metric]}>
      <svg width={690} height={250}>
        <Bg w={690} h={250} clear={c.clear} />
        {LINES.map((l) => {
          const i = ls.indexOf(l);
          if (i < 0) return null;
          return (
            <g key={l} className="tb-m tb-in" style={{ opacity: dimHov(c, l) }}>
              <rect className="tb-m" style={R(0, top + i * 2 * rowH, 690, i ? 1 : 0)} fill={C.rule} />
              <text className="tb-ax tb-m" x={2} y={14} fill={C.text} style={T(0, top + i * 2 * rowH)}>{l}</text>
              {([2023, 2025] as Year[]).map((y, k) => {
                const v = metricVal(metric, l, y), yy = top + (i * 2 + k) * rowH;
                return (
                  <g key={y} {...lineMark(c, l, () => [["Line", l], ["Year", String(y)], [METRIC_OPTS.find((m) => m[0] === metric)![1], `${v.toFixed(1)}${unit}`]])}>
                    <text className="tb-ax tb-m" x={0} y={4} textAnchor="end" style={T(L - 12, yy + rowH / 2)}>{y}</text>
                    <rect className="tb-m" style={R(L, yy + rowH * 0.14, x(v) - L, rowH * 0.72)} fill={y === 2023 ? C.slate : COL[l]} />
                    <text className="tb-lab tb-m" x={0} y={4} style={T(x(v) + 5, yy + rowH / 2)}>{v.toFixed(1)}</text>
                  </g>
                );
              })}
            </g>
          );
        })}
        <rect className="tb-m" style={R(x(avg) - 0.75, top, 1.5, bottom - top)} fill={C.ref} />
        <line x1={L} x2={690 - RR} y1={bottom} y2={bottom} stroke={C.rule} />
        {ticks(0, max, Math.round(max / step)).map((t) => <text key={t} x={x(t)} y={bottom + 16} textAnchor="middle" className="tb-ax">{t.toFixed(1)}</text>)}
      </svg>
    </Panel>
  );
}

function HourMultiples(c: Ctx) {
  const ls = linesFor(c);
  const PW = 710, gap = 16, L = 52, cellW = (PW - L - 10 - gap * (ls.length - 1)) / ls.length, top = 30, bottom = 168, MAX = 15;
  const y = (v: number) => bottom - (v / MAX) * (bottom - top);
  const dg = hourly("Green", 2025).find((p) => p.service_hour === 17)!.mean_wait_min - hourly("Green", 2023).find((p) => p.service_hour === 17)!.mean_wait_min;
  return (
    <Panel x={718} y={245} w={710} h={300} title={<>Red and Orange improved at every hour · <Suffix c={c} /></>}
      sub={<>—— thin grey = 2023 · <b className="text-white">━━ thick colour = 2025</b> · shaded bands = rush hours, 7–9 a.m. and 4–6 p.m.</>}>
      <svg width={710} height={250}>
        <Bg w={710} h={250} clear={c.clear} />
        <text transform={`translate(10 ${(top + bottom) / 2}) rotate(-90)`} textAnchor="middle" className="tb-ax">Wait (min)</text>
        {[0, 5, 10].map((t) => <text key={t} x={L - 6} y={y(t) + 4} textAnchor="end" className="tb-ax">{t.toFixed(1)}</text>)}
        {LINES.map((l) => {
          const i = ls.indexOf(l);
          if (i < 0) return null;
          const x0 = L + i * (cellW + gap);
          const x = (h: number) => x0 + ((h - HOURS[0]) / (HOURS[HOURS.length - 1] - HOURS[0])) * cellW;
          const d = (yr: Year) => hourly(l, yr).map((p, k) => `${k ? "L" : "M"}${x(p.service_hour).toFixed(1)},${y(p.mean_wait_min).toFixed(1)}`).join("");
          return (
            <g key={l} className="tb-m tb-in" style={{ opacity: dimHov(c, l) }}>
              <text className="tb-ax tb-m" x={0} y={0} textAnchor="middle" fill={C.text} style={T(x0 + cellW / 2, 18)}>{l}</text>
              <rect className="tb-m" style={R(x0, top, cellW, bottom - top)} fill="#1E2433" />
              {[7, 16].map((h) => <rect key={h} className="tb-m" style={R(x(h), top, x(h + 2) - x(h), bottom - top)} fill="#2E3749" />)}
              {[0, 5, 10].map((t) => <rect key={t} className="tb-m" style={R(x0, y(t), cellW, 1)} fill="#2F384A" />)}
              <path className="tb-m" style={P(d(2023))} fill="none" stroke="#94A3B8" strokeWidth={1.2} />
              <path className="tb-m" style={P(d(2025))} fill="none" stroke={COL[l]} strokeWidth={3} />
              {HOURS.map((h) => {
                const a = hourly(l, 2025).find((p) => p.service_hour === h)!, b = hourly(l, 2023).find((p) => p.service_hour === h)!;
                return <rect key={h} style={R(x(h) - cellW / 40, top, cellW / 20, bottom - top)} fill="transparent"
                  {...lineMark(c, l, () => [["Line", l], ["Hour", hr12(h)], ["2025 wait", `${a.mean_wait_min.toFixed(1)} min`], ["2023 wait", `${b.mean_wait_min.toFixed(1)} min`]])} />;
              })}
              {l === "Green" && (
                <g pointerEvents="none" className="tb-m" style={T(x(17), y(13.8))}>
                  <rect x={-31} y={0} width={62} height={30} fill="#1B212F" />
                  <text x={0} y={12} textAnchor="middle" className="tb-lab">{dg >= 0 ? "+" : ""}{dg.toFixed(1)} min</text>
                  <text x={0} y={25} textAnchor="middle" className="tb-lab">at 5 p.m.</text>
                </g>
              )}
              {[6, 12, 18, 24].map((h) => <text key={h} className="tb-ax tb-m" x={0} y={0} textAnchor="middle" style={T(h === 24 ? x(h) - 6 : x(h), bottom + 16)}>{h}</text>)}
              <text className="tb-ax tb-m" x={0} y={0} textAnchor="middle" fill={C.text} style={T(x0 + cellW / 2, bottom + 36)}>Hour of day</text>
            </g>
          );
        })}
      </svg>
    </Panel>
  );
}

function TripChange(c: Ctx) {
  const ls = linesFor(c);
  const v = (l: LineName) => score(l, "Trip time").change;
  const vs = ls.map(v);
  const lo = Math.min(0, ...vs) * 1.15, hi = Math.max(0, ...vs) * 1.15;
  const stp = nice((hi - lo) / 5), mn = Math.floor(lo / stp) * stp, mx = Math.ceil(hi / stp) * stp;
  const L = 70, RR = 30, PW = 690 - L - RR, top = 4, bottom = 228, rowH = (bottom - top) / ls.length;
  const x = (cc: number) => L + ((cc - mn) / (mx - mn)) * PW;
  return (
    <Panel x={12} y={560} w={690} h={324} title="Trips got faster on 3 lines; only Green got slower"
      sub={<>% change in trip time, 2023 → 2025 · Same station pairs · <span style={{ color: C.better }}>− = faster (better)</span> · <span style={{ color: C.worse }}>+ = slower</span></>}>
      <svg width={690} height={280}>
        <Bg w={690} h={280} clear={c.clear} />
        {LINES.map((l) => {
          const i = ls.indexOf(l);
          if (i < 0) return null;
          const cc = v(l), yy = top + i * rowH;
          return (
            <g key={l} style={{ opacity: dimHov(c, l) }} {...lineMark(c, l, () => [["Line", l], ["Trip-time change", fmt.pct(cc)], ["2023 matched trips", `${fmt.int(score(l, "Trip time").value_2023)} min`], ["2025 matched trips", `${fmt.int(score(l, "Trip time").value_2025)} min`]])}>
              <text className="tb-ax tb-m" x={0} y={4} textAnchor="end" fill={C.text} style={T(L - 22, yy + rowH / 2)}>{l}</text>
              <rect className="tb-m" style={R(Math.min(x(0), x(cc)), yy + rowH * 0.18, Math.abs(x(cc) - x(0)), rowH * 0.64)} fill={COL[l]} />
              <text className="tb-lab tb-m" x={0} y={4} textAnchor={cc < 0 ? "end" : "start"} style={T(cc < 0 ? x(cc) - 5 : x(cc) + 5, yy + rowH / 2)}>{cc > 0 ? "+" : ""}{cc.toFixed(1)}%</text>
            </g>
          );
        })}
        <rect className="tb-m" style={R(x(0) - 0.5, top, 1, bottom - top)} fill={C.ref} />
        <line x1={L} x2={690 - RR} y1={bottom} y2={bottom} stroke={C.rule} />
        {ticks(mn, mx, 5).map((t) => <text key={t} x={x(t)} y={bottom + 16} textAnchor="middle" className="tb-ax">{t > 0 ? "+" : ""}{t.toFixed(1)}%</text>)}
        <text x={L + PW / 2} y={bottom + 40} textAnchor="middle" className="tb-ax" fill={C.text}>◀ faster  % change in trip time  slower ▶</text>
      </svg>
    </Panel>
  );
}

function Swing(c: Ctx) {
  const ls = linesFor(c);
  const L = 100, RR = 30, PW = 710 - L - RR, top = 4, bottom = 228, rowH = (bottom - top) / ls.length, MAX = 14;
  const x = (v: number) => L + (v / MAX) * PW;
  return (
    <Panel x={718} y={560} w={710} h={324} title="How much waits swing through the day"
      sub={<><b className="text-white">2025: ● best hour —— worst hour ●</b> · separate slate ● = 2023 worst hour</>}>
      <svg width={710} height={280}>
        <Bg w={710} h={280} clear={c.clear} />
        {Array.from({ length: 14 }, (_, t) => <line key={t} x1={x(t)} x2={x(t)} y1={top} y2={bottom} stroke="#2A3244" />)}
        {LINES.map((l) => {
          const i = ls.indexOf(l);
          if (i < 0) return null;
          const a = hourly(l, 2025), b = hourly(l, 2023);
          const best = a.reduce((p, q) => (q.mean_wait_min < p.mean_wait_min ? q : p)), worst = a.reduce((p, q) => (q.mean_wait_min > p.mean_wait_min ? q : p));
          const w23 = b.reduce((p, q) => (q.mean_wait_min > p.mean_wait_min ? q : p));
          const yy = top + i * rowH + rowH / 2;
          return (
            <g key={l} style={{ opacity: dimHov(c, l) }} {...lineMark(c, l, () => [["Line", l], ["2025 best hour", `${hr12(best.service_hour)}, ${best.mean_wait_min.toFixed(1)} min`], ["2025 worst hour", `${hr12(worst.service_hour)}, ${worst.mean_wait_min.toFixed(1)} min`], ["2023 worst hour", `${hr12(w23.service_hour)}, ${w23.mean_wait_min.toFixed(1)} min`]])}>
              <text className="tb-ax tb-m" x={0} y={4} fill={C.text} style={T(L - 70, yy)}>{l}</text>
              <rect className="tb-m" style={R(x(best.mean_wait_min), yy - 1.5, x(worst.mean_wait_min) - x(best.mean_wait_min), 3)} fill={COL[l]} />
              <circle className="tb-m" style={Ci(x(w23.mean_wait_min), yy, 7)} fill={C.slate} />
              <circle className="tb-m" style={Ci(x(best.mean_wait_min), yy, 7)} fill={COL[l]} />
              <circle className="tb-m" style={Ci(x(worst.mean_wait_min), yy, 7)} fill={COL[l]} />
            </g>
          );
        })}
        <line x1={L} x2={710 - RR} y1={bottom} y2={bottom} stroke={C.rule} />
        {Array.from({ length: 14 }, (_, t) => <text key={t} x={x(t)} y={bottom + 16} textAnchor="middle" className="tb-ax">{t.toFixed(1)}</text>)}
        <text x={L + PW / 2} y={bottom + 40} textAnchor="middle" className="tb-ax" fill={C.text}>Weekday wait (min), same 0–14 scale as the average-wait chart</text>
      </svg>
    </Panel>
  );
}

/* ---------------- Page 2 ---------------- */
function avgs(year: Year) {
  const all = stations(year);
  return { r: all.reduce((a, s) => a + s.daily_entries, 0) / all.length, w: all.reduce((a, s) => a + s.extra_wait_min, 0) / all.length };
}
const hot = (s: Station, a: { r: number; w: number }) => s.daily_entries > a.r && s.extra_wait_min > a.w;
const stDim = (c: Ctx, id: string) => (c.st && c.st !== id ? 0.22 : 1);

function TopTen(c: Ctx & { year: Year }) {
  const { year } = c;
  const a = avgs(year);
  const ls = linesFor(c);
  const top = [...stations(year)].filter((s) => linesOf(s).some((l) => ls.includes(l))).sort((p, q) => q.rider_hours_lost - p.rider_hours_lost).slice(0, 10);
  const L = 150, RR = 40, PW = 550 - L - RR, t0 = 4, bottom = 596, rowH = (bottom - t0) / 10, MAX = 250;
  const x = (v: number) => L + (Math.min(v, MAX) / MAX) * PW;
  return (
    <Panel x={8} y={184} w={550} h={704} size={13} title={<>North Station loses the most rider time · <Suffix c={c} /></>}
      sub={<>Top 10, {year} · daily entries × extra wait · <span style={{ color: C.gold }}>gold = above average on both</span></>}>
      <svg width={550} height={660}>
        <Bg w={550} h={660} clear={c.clear} />
        {top.map((s, i) => {
          const yy = t0 + i * rowH;
          return (
            <g key={s.station} className="tb-m tb-mark tb-in" style={{ opacity: stDim(c, s.station) }} onClick={() => c.pickSt(s.station)}
              onMouseMove={(e) => c.tipAt(e, [["Station", s.station_name], ["Rider-hours lost a day", s.rider_hours_lost.toFixed(0)], ["Daily entries", fmt.int(s.daily_entries)], ["Extra wait per rider", `${s.extra_wait_min.toFixed(2)} min`]])} onMouseLeave={c.hide}>
              <text className="tb-ax tb-m" x={0} y={4} textAnchor="end" fill={C.text} style={T(L - 12, yy + rowH / 2)}>{s.station_name}</text>
              <rect className="tb-m" style={R(L, yy + rowH * 0.15, x(s.rider_hours_lost) - L, rowH * 0.7)} fill={hot(s, a) ? C.gold : C.slate} />
              <text className="tb-lab tb-m" x={0} y={4} style={T(x(s.rider_hours_lost) + 5, yy + rowH / 2)}>{Math.round(s.rider_hours_lost)}</text>
            </g>
          );
        })}
        <line x1={L} x2={L} y1={t0} y2={bottom} stroke={C.rule} />
        {[0, 50, 100, 150, 200, 250].map((t) => <text key={t} x={x(t)} y={bottom + 16} textAnchor="middle" className="tb-ax">{t}</text>)}
        <text x={L + PW / 2} y={bottom + 36} textAnchor="middle" className="tb-ax" fill={C.text}>Rider-hours lost per day</text>
      </svg>
    </Panel>
  );
}

function Scatter(c: Ctx & { year: Year }) {
  const { year } = c;
  const a = avgs(year);
  const ls = linesFor(c);
  const L = 56, RR = 34, PW = 872 - L - RR, top = 4, bottom = 255, XM = 12000, YM = 1.75;
  const x = (v: number) => L + (Math.min(v, XM) / XM) * PW;
  const y = (v: number) => bottom - (Math.min(v, YM) / YM) * (bottom - top);
  const dots = stations(year).flatMap((s) => linesOf(s).filter((l) => ls.includes(l)).map((l) => ({ s, l })));
  const labels = ["Haymarket", "Copley", "North Station"];
  return (
    <Panel x={566} y={184} w={872} h={352} size={13} title="Busy downtown hubs pay the biggest price for bunched trains"
      sub="Each dot = a station · lines = system averages · gold ring = busy and above-average extra wait · Park Street sits behind Copley">
      <svg width={872} height={300}>
        <Bg w={872} h={300} clear={c.clear} />
        {[0, 0.5, 1, 1.5].map((t) => <g key={t}><line x1={L} x2={L + PW} y1={y(t)} y2={y(t)} stroke="#2A3244" /><text x={L - 8} y={y(t) + 4} textAnchor="end" className="tb-ax">{t.toFixed(2)}</text></g>)}
        <text transform={`translate(12 ${(top + bottom) / 2}) rotate(-90)`} textAnchor="middle" className="tb-ax">Extra wait per rider (min)</text>
        <rect className="tb-m" style={R(x(a.r) - 0.75, top, 1.5, bottom - top)} fill={C.ref} />
        <rect className="tb-m" style={R(L, y(a.w) - 0.75, PW, 1.5)} fill={C.ref} />
        {dots.map(({ s, l }) => {
          const on = c.st === s.station;
          return (
            <g key={s.station + l} className="tb-m tb-mark tb-in" style={{ opacity: stDim(c, s.station) }}
              onClick={() => { c.pickSt(s.station); c.focus(l); }}
              onMouseMove={(e) => c.tipAt(e, [["Station", s.station_name], ["Line", l], ["Daily entries", fmt.int(s.daily_entries)], ["Extra wait per rider", `${s.extra_wait_min.toFixed(2)} min`]])} onMouseLeave={c.hide}>
              <circle className="tb-m" style={Ci(x(s.daily_entries), y(s.extra_wait_min), hot(s, a) ? 11 : 0)} fill={C.gold} opacity={0.85} />
              <circle className="tb-m" style={Ci(x(s.daily_entries), y(s.extra_wait_min), on ? 8.5 : 6.5)} fill={COL[l]} stroke={on ? "#fff" : "none"} strokeWidth={2} />
            </g>
          );
        })}
        {stations(year).filter((s) => labels.includes(s.station_name) && dots.some((d) => d.s === s)).map((s) => (
          <text key={s.station} className="tb-lab tb-m" x={0} y={0} textAnchor="middle" fontWeight={700} pointerEvents="none" style={{ ...T(x(s.daily_entries), y(s.extra_wait_min) + 26), opacity: stDim(c, s.station) }}>{s.station_name}</text>
        ))}
        {ticks(0, XM, 12).map((t) => <text key={t} x={x(t)} y={bottom + 16} textAnchor="middle" className="tb-ax">{fmt.int(t)}</text>)}
        <text x={L + PW / 2} y={bottom + 36} textAnchor="middle" className="tb-ax" fill={C.text}>Daily gated entries (riders a day)</text>
      </svg>
    </Panel>
  );
}

function Heat(c: Ctx) {
  const lo = 4, hi = 10; // diverging red ramp on pct_change, as in the workbook
  const mix = (v: number) => { const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo))); const A = [0x3E, 0x40, 0x4D], B = [0xD6, 0x5F, 0x45]; return `rgb(${A.map((cc, i) => Math.round(cc + (B[i] - cc) * t)).join(",")})`; };
  return (
    <Panel x={566} y={552} w={454} h={336} size={13} title="The C branch slowed down the most"
      sub="Green Line trip-time change, 2023 → 2025, by branch and track section · stronger red = bigger slowdown">
      <div className="tb-heat" onClick={(e) => { if (e.target === e.currentTarget) c.clear(); }}>
        <span />
        {ZONES.map((z) => <span key={z} className="tb-heat-h">{z}</span>)}
        {BRANCHES.map((b) => (
          <div key={b} className="contents">
            <span className="tb-heat-r">{b.replace("Green-", "")} branch</span>
            {ZONES.map((z) => {
              const cell = zones.find((r) => r.branch === b && r.zone === z)!;
              return <button key={z} className="tb-heat-c tb-m" style={{ background: mix(cell.pct_change) }} onClick={() => c.focus("Green")}
                onMouseMove={(e) => c.tipAt(e, [["Branch", b], ["Track section", z], ["Trip-time change", `+${cell.pct_change.toFixed(1)}%`], ["Segments", String(cell.segments)]])} onMouseLeave={c.hide}>+{cell.pct_change.toFixed(1)}%</button>;
            })}
          </div>
        ))}
      </div>
    </Panel>
  );
}

const DOWNTOWN = ["Copley", "Downtown Crossing", "Government Center", "Haymarket", "North Station", "Park Street"];
function Downtown(c: Ctx & { year: Year }) {
  const { year } = c;
  const ls = linesFor(c);
  const ok = (r: SR) => r.year === year && ls.includes(r.line);
  const rows = DOWNTOWN.filter((n) => SRS.some((r) => r.station_name === n && ok(r)));
  const L = 140, RR = 16, PW = 410 - L - RR, top = 4, bottom = 222, rowH = (bottom - top) / Math.max(1, rows.length), MAX = 2.2;
  const x = (v: number) => L + (v / MAX) * PW;
  return (
    <Panel x={1028} y={552} w={410} h={336} size={13} title="Downtown stations: extra wait by route" sub="One dot per route · Green branches B→E top to bottom · hover for details">
      <svg width={410} height={270}>
        <Bg w={410} h={270} clear={c.clear} />
        {[0, 0.5, 1, 1.5, 2].map((t) => <line key={t} x1={x(t)} x2={x(t)} y1={top} y2={bottom} stroke="#2A3244" />)}
        {rows.map((n, i) => {
          const rs = SRS.filter((r) => r.station_name === n && ok(r));
          const yy = top + i * rowH;
          return (
            <g key={n} className="tb-m tb-in" style={{ opacity: stDim(c, rs[0]?.station ?? "") }}>
              <rect className="tb-m" style={R(0, yy, 410, i ? 1 : 0)} fill={C.rule} />
              <text className="tb-ax tb-m" x={0} y={4} fill={C.text} style={T(4, yy + rowH / 2)}>{n}</text>
              {rs.map((r) => {
                const k = r.route_id.startsWith("Green-") ? BRANCHES.indexOf(r.route_id) : 1.5;
                return <circle key={r.route_id} className="tb-m tb-mark" style={Ci(x(r.extra_wait_min), yy + rowH * (0.2 + (k / 3) * 0.6), 6)} fill={COL[r.line]}
                  onClick={() => c.focus(r.line)}
                  onMouseMove={(e) => c.tipAt(e, [["Station", n], ["Route", r.route_id], ["Extra wait per rider", `${r.extra_wait_min.toFixed(2)} min`]])} onMouseLeave={c.hide} />;
              })}
            </g>
          );
        })}
        <line x1={L} x2={L + PW} y1={bottom} y2={bottom} stroke={C.rule} />
        {[0, 0.5, 1, 1.5, 2].map((t) => <text key={t} x={x(t)} y={bottom + 16} textAnchor="middle" className="tb-ax">{t.toFixed(2)}</text>)}
        <text x={L + PW / 2} y={bottom + 36} textAnchor="middle" className="tb-ax" fill={C.text}>Extra wait per rider (min)</text>
      </svg>
    </Panel>
  );
}
