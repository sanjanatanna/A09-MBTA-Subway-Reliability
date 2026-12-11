"use client";
import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP, MQ } from "@/lib/motion";
import { LINES, LINE_COLOR, LINE_TEXT, lineYear, headline } from "@/lib/data";
import { TrainCar } from "./Train";
import { useRide } from "./Ride";
import { ProjectLinks } from "./ui";

const DEST = { Red: "Alewife", Orange: "Oak Grove", Blue: "Wonderland", Green: "Medford/Tufts" } as const;
const FLAP = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789./ ";

/** Split-flap text: letters spin through the alphabet before settling. */
function Flap({ text, delay = 0, run }: { text: string; delay?: number; run: number }) {
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (matchMedia(MQ.reduce).matches) { setShown(text); return; }
    let f = 0;
    const total = 14 + text.length * 2;
    let id = 0;
    const start = setTimeout(() => {
      id = window.setInterval(() => {
        f++;
        setShown(
          text
            .split("")
            .map((c, i) => (c === " " || f > 8 + i * 2 ? c : FLAP[Math.floor(Math.random() * FLAP.length)]))
            .join("")
        );
        if (f >= total) clearInterval(id);
      }, 45);
    }, delay);
    return () => { clearTimeout(start); clearInterval(id); };
  }, [text, delay, run]);
  return (
    <span className="flap" aria-hidden="true">
      {shown.split("").map((c, i) => <span key={i}>{c === " " ? " " : c}</span>)}
    </span>
  );
}

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const { idx, go } = useRide();
  const [run, setRun] = useState(0);
  const [car, setCar] = useState(0);
  useEffect(() => { if (idx === 0) setRun((r) => r + 1); }, [idx]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.from(".hero-in", { opacity: 0, y: 40, rotateX: -60, transformPerspective: 800, duration: 1, stagger: 0.12, ease: "expo.out", delay: 1.6 });
        gsap.from(".board-row", { opacity: 0, x: 40, duration: 0.6, stagger: 0.1, ease: "power3.out", delay: 2.0 });
        // A train pulls in, opens its doors, and leaves — on a loop, a different line each time.
        const t = gsap.timeline({ repeat: -1, delay: 0.8 });
        t.call(() => setCar((c) => c + 1))
          .fromTo(".hero-train", { x: "110vw" }, { x: 0, duration: 2.6, ease: "power3.out" })
          .to(".hero-train .car-wins b", { scaleX: 0.15, duration: 0.5, ease: "power2.inOut" }, "+=0.15")
          .to(".hero-train .car-wins b", { scaleX: 1, duration: 0.5, ease: "power2.inOut" }, "+=1.8")
          .to(".hero-train", { x: "-130vw", duration: 2.2, ease: "power2.in" }, "+=0.3")
          .to({}, { duration: 0.8 });
      });
    },
    { scope: root }
  );

  const line = LINES[(car + 3) % 4];
  const w25 = headline.wait25, w23 = headline.wait23;

  return (
    <header ref={root} className="hero relative flex min-h-[100svh] flex-col overflow-hidden">
      <div className="tiles" aria-hidden="true" />
      <div className="station-sign" aria-hidden="true">
        <span className="t-roundel">T</span>
        <span>RELIABILITY</span>
        <span className="text-mute">· inbound and outbound ·</span>
        <span className="flex gap-1.5">{LINES.map((l) => <i key={l} style={{ background: LINE_COLOR[l] }} />)}</span>
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 grid-cols-[minmax(0,1fr)] items-center gap-10 px-6 pt-24 pb-60 md:px-10 lg:grid-cols-[1.15fr_1fr]">
        <div className="hero-copy">
          <p className="hero-in eyebrow">BA777 · Team A09 · A ride through our data</p>
          <h1 className="hero-in display mt-5 text-5xl leading-[1.02] sm:text-6xl xl:text-7xl">
            You left early.
            <br />
            <em className="text-gold">You still arrived late.</em>
          </h1>
          <p className="hero-in mt-6 max-w-xl text-lg leading-relaxed text-mute sm:text-xl">
            Planned ahead, checked the app, and still missed it? Maybe it isn’t you. Trains bunch up, then leave long gaps, and an average
            hides both. We measured Boston’s subway in January–June 2023 and again in 2025 to see what changed.
          </p>
          <div className="hero-in mt-8 flex flex-wrap items-center gap-4">
            <button onClick={() => go(1)} className="board-btn">
              Board the train <span aria-hidden="true">→</span>
            </button>
            <span className="text-sm text-dim">or just scroll</span>
          </div>
          <div className="hero-in mt-6"><ProjectLinks small /></div>
        </div>

        <div className="hero-in board" role="table" aria-label="Average wait for a train, 2025 compared with 2023">
          <div className="board-head" role="row">
            <span role="columnheader">Line · to</span>
            <span role="columnheader">Avg wait 2025</span>
            <span role="columnheader">2023</span>
          </div>
          {LINES.map((l, i) => {
            const a = lineYear(l, 2025).mean_wait_min, b = lineYear(l, 2023).mean_wait_min;
            const worse = a > b;
            return (
              <div key={l} className="board-row" role="row">
                <span role="cell" className="flex items-center gap-2.5">
                  <i className="board-dot" style={{ background: LINE_COLOR[l] }} />
                  <span className="sr-only">{l} Line to {DEST[l]}</span>
                  <Flap text={DEST[l].toUpperCase()} delay={300 + i * 180} run={run} />
                </span>
                <span role="cell" className={worse ? "text-red-t" : "text-[#FFC94D]"}>
                  <span className="sr-only">{a.toFixed(1)} minutes</span>
                  <Flap text={`${a.toFixed(1)} MIN`} delay={600 + i * 180} run={run} />
                </span>
                <span role="cell" className="text-dim">
                  <span className="sr-only">{b.toFixed(1)} minutes</span>
                  <Flap text={b.toFixed(1)} delay={700 + i * 180} run={run} />
                </span>
              </div>
            );
          })}
          <p className="board-foot">
            Network average <b className="text-fog">{w25.toFixed(1)} min</b> vs {w23.toFixed(1)} in 2023 ·{" "}
            <span style={{ color: LINE_TEXT.Green }}>Green Line got slower</span>
          </p>
        </div>
      </div>

      <div className="platform" aria-hidden="true">
        <div className="hero-train" style={{ ["--c" as string]: LINE_COLOR[line] }}>
          <TrainCar color={LINE_COLOR[line]} dest={`${line.toUpperCase()} · ${DEST[line].toUpperCase()}`} lead />
          <TrainCar color={LINE_COLOR[line]} dest={DEST[line].toUpperCase()} />
          <TrainCar color={LINE_COLOR[line]} dest={DEST[line].toUpperCase()} />
        </div>
        <div className="platform-edge"><span>MIND THE GAP · STAND BEHIND THE YELLOW LINE</span></div>
      </div>
    </header>
  );
}
