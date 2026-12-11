"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { gsap, useGSAP, MQ } from "@/lib/motion";
import { stations, stationRoutes, hourly, LINE_COLOR, type LineName } from "@/lib/data";
import { ChapterHead } from "./ui";

/* "Your trip": pick a station, a route and a time, and see what our 2025 data says about your wait,
   plus the trains the MBTA predicts at that station right now (from the MBTA's free public API). */

const hourLabel = (h: number) => (h === 24 || h === 0 ? "12 a.m." : h === 12 ? "12 p.m." : h > 12 ? `${h - 12} p.m.` : `${h} a.m.`);
const lineOf = (route: string) => route.split("-")[0] as LineName;

export function TripCalc() {
  const root = useRef<HTMLElement>(null);
  const list = useMemo(() => [...stations(2025)].sort((a, b) => a.station_name.localeCompare(b.station_name)), []);
  const [st, setSt] = useState("place-north");
  const routes = useMemo(() => stationRoutes(st, 2025), [st]);
  const [route, setRoute] = useState(routes[0]?.route_id ?? "");
  const [hour, setHour] = useState(8);
  const [trips, setTrips] = useState(10);
  useEffect(() => { if (!routes.find((r) => r.route_id === route)) setRoute(routes[0]?.route_id ?? ""); }, [routes, route]);
  useEffect(() => { const h = new Date().getHours(); setHour(h < 5 ? 24 : h); }, []);

  const s = list.find((x) => x.station === st)!;
  const r = routes.find((x) => x.route_id === route) ?? routes[0];
  const line = r ? r.line : lineOf(route);
  const r23 = stationRoutes(st, 2023).find((x) => x.route_id === r?.route_id);
  const w25 = hourly(line, 2025).find((x) => x.service_hour === hour)?.mean_wait_min;
  const w23 = hourly(line, 2023).find((x) => x.service_hour === hour)?.mean_wait_min;
  const extra = r?.extra_wait_min ?? s.extra_wait_min;
  const yearly = (extra * trips * 52) / 60;

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MQ.motion, () => {
      gsap.fromTo(".tc-out > *", { y: 50, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.12, ease: "power2.out", scrollTrigger: { trigger: ".tc-grid", start: "top 85%", end: "top 45%", scrub: 0.5 } });
    });
    return () => mm.revert();
  }, { scope: root });

  // Numbers roll to their new value whenever an input changes.
  const out = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!out.current || matchMedia(MQ.reduce).matches) return;
    gsap.fromTo(out.current.querySelectorAll(".tc-num"), { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, stagger: 0.05, ease: "power3.out" });
  }, [st, route, hour, trips]);

  return (
    <section ref={root} id="your-trip" className="mx-auto max-w-[110rem] px-6 py-20 md:px-12 2xl:px-16 md:py-24">
      <ChapterHead n="10" kicker="Try it yourself" title="Your trip, in our data.">
        Pick the station you board at, your line and when you usually ride. The numbers come from our January–June 2025 data; the live board shows
        the trains the MBTA predicts at that station right now.
      </ChapterHead>

      <div className="tc-grid mt-14">
        <div className="tc-in" style={{ ["--c" as string]: LINE_COLOR[line] }}>
          <label className="tc-field">
            <span>I board at</span>
            <select value={st} onChange={(e) => setSt(e.target.value)}>
              {list.map((x) => <option key={x.station} value={x.station}>{x.station_name}</option>)}
            </select>
          </label>
          <div className="tc-field">
            <span>On the</span>
            <div className="tc-chips" role="radiogroup" aria-label="Route">
              {routes.map((x) => (
                <button key={x.route_id} role="radio" aria-checked={x.route_id === r?.route_id} className={x.route_id === r?.route_id ? "on" : ""}
                  style={{ ["--c" as string]: LINE_COLOR[x.line] }} onClick={() => setRoute(x.route_id)}>
                  {x.route_id.replace("-", " ")}
                </button>
              ))}
            </div>
          </div>
          <label className="tc-field">
            <span>Around <b>{hourLabel(hour)}</b></span>
            <input type="range" min={5} max={24} value={hour} onChange={(e) => setHour(Number(e.target.value))} />
          </label>
          <label className="tc-field">
            <span><b>{trips}</b> rides a week</span>
            <input type="range" min={1} max={20} value={trips} onChange={(e) => setTrips(Number(e.target.value))} />
          </label>
        </div>

        <div ref={out} className="tc-out" style={{ ["--c" as string]: LINE_COLOR[line] }}>
          <div className="tc-card">
            <p className="tc-k">Average wait for a {line} Line train around {hourLabel(hour)}</p>
            <p className="tc-num">{w25 != null ? `${w25.toFixed(1)} min` : "—"}</p>
            {w23 != null && w25 != null && (
              <p className={`tc-d ${w25 > w23 ? "bad" : "good"}`}>{w25 > w23 ? "▲" : "▼"} {Math.abs(w25 - w23).toFixed(1)} min vs {w23.toFixed(1)} in 2023</p>
            )}
          </div>
          <div className="tc-card">
            <p className="tc-k">Extra wait from bunching at {s.station_name}{r ? ` (${r.route_id.replace("-", " ")})` : ""}</p>
            <p className="tc-num">{extra.toFixed(2)} min</p>
            <p className="tc-d">{r23 ? `${r23.extra_wait_min.toFixed(2)} min in 2023 · ` : ""}per trip, on average</p>
          </div>
          <div className="tc-card big">
            <p className="tc-k">At {trips} rides a week, bunching alone costs you about</p>
            <p className="tc-num">{yearly.toFixed(1)} hours</p>
            <p className="tc-d">a year, standing on the platform. Across all {Math.round(s.daily_entries).toLocaleString("en-US")} daily riders here, that is {s.rider_hours_lost.toFixed(0)} rider-hours a day.</p>
          </div>
          <LiveBoard stop={st} route={r?.route_id ?? ""} name={s.station_name} avg={w25} />
        </div>
      </div>
      <p className="mt-6 text-sm text-dim">Estimates use station and line averages for January–June 2025, so your own trips will vary.</p>
    </section>
  );
}

type Pred = { t: number; dir: number };

/** The next trains the MBTA predicts at this stop and route, refreshed every 30 seconds. */
function LiveBoard({ stop, route, name, avg }: { stop: string; route: string; name: string; avg?: number }) {
  const [preds, setPreds] = useState<Pred[] | null>(null);
  const [dest, setDest] = useState<string[]>([]);
  const [err, setErr] = useState(false);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!route) return;
    let live = true;
    setPreds(null); setErr(false);
    const base = "https://api-v3.mbta.com";
    fetch(`${base}/routes/${route}`).then((x) => x.json()).then((j) => { if (live) setDest(j?.data?.attributes?.direction_destinations ?? []); }).catch(() => {});
    const load = () =>
      fetch(`${base}/predictions?filter[stop]=${stop}&filter[route]=${route}&sort=departure_time&page[limit]=12`)
        .then((x) => { if (!x.ok) throw new Error(); return x.json(); })
        .then((j) => {
          if (!live) return;
          const t0 = Date.now();
          setNow(t0);
          const p: Pred[] = (j.data ?? [])
            .map((d: { attributes: { departure_time: string | null; arrival_time: string | null; direction_id: number } }) => ({ t: Date.parse(d.attributes.departure_time ?? d.attributes.arrival_time ?? ""), dir: d.attributes.direction_id }))
            .filter((x: Pred) => Number.isFinite(x.t) && x.t >= t0 - 30_000);
          setPreds(p);
        })
        .catch(() => live && setErr(true));
    load();
    const id = setInterval(load, 30_000);
    const tick = setInterval(() => live && setNow(Date.now()), 5_000);
    return () => { live = false; clearInterval(id); clearInterval(tick); };
  }, [stop, route]);

  const byDir = [0, 1].map((d) => (preds ?? []).filter((p) => p.dir === d).slice(0, 3));
  return (
    <div className="tc-card live">
      <p className="tc-k"><span className="tc-dot" aria-hidden="true" /> Live now at {name}</p>
      {err ? (
        <p className="tc-d">Live train times are not available here. They show on the public site.</p>
      ) : !preds ? (
        <p className="tc-d">Checking the MBTA’s live predictions…</p>
      ) : preds.length === 0 ? (
        <p className="tc-d">No trains predicted right now. Service may be finished for the night.</p>
      ) : (
        <div className="tc-live">
          {byDir.map((ps, d) => ps.length > 0 && (
            <div key={d} className="tc-dir">
              <span className="tc-to">to {dest[d] ?? (d ? "inbound" : "outbound")}</span>
              <span className="tc-mins">{ps.map((p) => Math.max(0, Math.round((p.t - now) / 60000))).map((m) => (m === 0 ? "now" : `${m} min`)).join(" · ")}</span>
              <span className="tc-track" aria-hidden="true">
                <i className="tc-stn" />
                {ps.map((p, k) => {
                  const m = Math.max(0, (p.t - now) / 60000);
                  return <b key={k} className="tc-tr" style={{ left: `${96 - Math.min(m, 20) * 4.6}%` }} />;
                })}
              </span>
              {ps.length > 1 && (
                <span className="tc-gap">gap {Math.round((ps[1].t - ps[0].t) / 60000)} min{avg ? ` · 2025 average ${avg.toFixed(1)}` : ""}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
