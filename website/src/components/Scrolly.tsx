"use client";
import { useRef } from "react";
import { gsap, useGSAP, MQ } from "@/lib/motion";
import { TrainCar } from "./Train";
import { LINES, LINE_COLOR, LINE_TEXT, lineYear, score, headline, PIPELINE, type LineName } from "@/lib/data";

/* Scroll-driven set pieces. Every effect is scrubbed to the scroll position: scroll down and it plays,
   scroll up and it rewinds. Under reduced motion everything simply sits in place. */

/** Giant type that slides sideways as you scroll: alternate rows travel in opposite directions. */
export function Marquee({ rows }: { rows: { text: string; accent?: string }[] }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MQ.motion, () => {
      gsap.utils.toArray<HTMLElement>(".mq-row", root.current).forEach((r, i) => {
        gsap.fromTo(r, { xPercent: i % 2 ? -30 : 0 }, { xPercent: i % 2 ? 0 : -30, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.6 } });
      });
      const train = root.current!.querySelector<HTMLElement>(".mq-train")!;
      gsap.fromTo(train, { x: () => -train.offsetWidth }, { x: () => innerWidth, ease: "none", immediateRender: true, scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.4, invalidateOnRefresh: true } });
    });
    return () => mm.revert();
  }, { scope: root });
  return (
    <div ref={root} className="mq" aria-hidden="true">
      {rows.map((r, i) => (
        <div key={i} style={{ display: "contents" }}>
          <div className={`mq-row${i % 2 ? " outline" : ""}`} style={r.accent ? { color: r.accent } : undefined}>
            {Array.from({ length: 4 }, (_, k) => <span key={k}>{r.text}</span>)}
          </div>
          {i === 0 && (
            <div className="mq-line">
              <div className="mq-train">
                <TrainCar color={r.accent ?? "#F2C14E"} dest={r.text.split("·")[1]?.trim() ?? "A09 Line"} lead />
                <TrainCar color={r.accent ?? "#F2C14E"} />
                <TrainCar color={r.accent ?? "#F2C14E"} />
              </div>
              <div className="mq-rails" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/** A statement pinned in place while its words light up one by one as you scroll. */
export function Statement({ eyebrow, words }: { eyebrow: string; words: { w: string; c?: string }[] }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(`${MQ.motion} and (min-width: 900px)`, () => {
      const ws = gsap.utils.toArray<HTMLElement>(".st-w", root.current);
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "+=140%", pin: true, scrub: 0.5 } });
      tl.fromTo(ws, { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: "none", duration: 0.4 })
        .fromTo(".st-rule", { scaleX: 0 }, { scaleX: 1, duration: 1, ease: "none" }, 0);
    });
    return () => mm.revert();
  }, { scope: root });
  return (
    <section ref={root} className="st">
      <div className="st-in">
        <p className="eyebrow">{eyebrow}</p>
        <p className="st-text">
          {words.map((x, i) => <span key={i} className="st-w" style={x.c ? { color: x.c } : undefined}>{x.w} </span>)}
        </p>
        <span className="st-rule" />
      </div>
    </section>
  );
}

const DEST: Record<LineName, string> = { Red: "Alewife · Ashmont · Braintree", Orange: "Oak Grove · Forest Hills", Blue: "Wonderland · Bowdoin", Green: "B · C · D · E branches" };

/** The four lines as a sideways rail: you scroll down, the lines glide past from right to left
    and a train rides the track underneath. */
export function LinesRail() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(`${MQ.motion} and (min-width: 900px)`, () => {
      const track = root.current!.querySelector<HTMLElement>(".rail-track")!;
      const dist = () => track.scrollWidth - innerWidth;
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 0.7, invalidateOnRefresh: true } });
      tl.to(track, { x: () => -dist(), ease: "none" }, 0)
        .fromTo(".rail-train", { left: "0%" }, { left: "100%", ease: "none" }, 0)
        .fromTo(".rail-fill", { scaleX: 0 }, { scaleX: 1, ease: "none" }, 0);
      gsap.utils.toArray<HTMLElement>(".rail-card", root.current).forEach((c) => {
        gsap.fromTo(c.querySelectorAll(".rc-big, .rc-row"), { y: 60, opacity: 0 }, {
          y: 0, opacity: 1, stagger: 0.08, ease: "power2.out",
          scrollTrigger: { trigger: c, containerAnimation: tl, start: "left 85%", end: "left 45%", scrub: 0.5 },
        });
      });
    });
    return () => mm.revert();
  }, { scope: root });

  return (
    <section ref={root} className="rail" aria-label="The four lines, 2023 vs 2025">
      <div className="rail-track">
        <div className="rail-intro">
          <p className="eyebrow">Four lines · 2023 → 2025</p>
          <h2 className="display">Three lines got faster.<br /><em style={{ color: LINE_TEXT.Green }}>One got slower.</em></h2>
          <p className="rail-hint">Keep scrolling: the lines roll past →</p>
        </div>
        {LINES.map((l) => {
          const a = lineYear(l, 2023), b = lineYear(l, 2025);
          const waitCh = ((b.mean_wait_min - a.mean_wait_min) / a.mean_wait_min) * 100;
          const trip = score(l, "Trip time").change;
          const worse = waitCh > 0;
          return (
            <article key={l} className="rail-card" style={{ ["--c" as string]: LINE_COLOR[l] }}>
              <header className="rc-head"><span className="rc-roundel">{l[0]}</span><div><b>{l} Line</b><span>{DEST[l]}</span></div></header>
              <p className="rc-big"><span>{b.mean_wait_min.toFixed(1)}</span><small>min average wait, 2025</small></p>
              <div className="rc-row"><span>Average wait</span><b className={worse ? "bad" : "good"}>{a.mean_wait_min.toFixed(1)} → {b.mean_wait_min.toFixed(1)} min · {worse ? "▲" : "▼"} {Math.abs(waitCh).toFixed(1)}%</b></div>
              <div className="rc-row"><span>Trip time</span><b className={trip > 0 ? "bad" : "good"}>{trip > 0 ? "+" : ""}{trip.toFixed(1)}%</b></div>
              <div className="rc-row"><span>Share of wait from bunching</span><b className="bad">{a.extra_wait_share_pct.toFixed(1)}% → {b.extra_wait_share_pct.toFixed(1)}%</b></div>
              <div className="rc-row"><span>Daily gated entries, 2025</span><b>{Math.round(b.daily_entries).toLocaleString("en-US")}</b></div>
            </article>
          );
        })}
      </div>
      <div className="rail-line" aria-hidden="true">
        <i className="rail-fill" />
        <span className="rail-train">{LINES.map((l) => <i key={l} style={{ background: LINE_COLOR[l] }} />)}</span>
      </div>
    </section>
  );
}

/** The opening screen pins and shrinks into a framed card while giant type slides past behind it,
    in opposite directions. Scrolling back up grows it to full screen again. */
export function HeroStage({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(`${MQ.motion} and (min-width: 900px)`, () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "+=110%", pin: true, scrub: 0.6 } });
      tl.to(".hs-card", { scale: 0.58, ease: "power2.inOut", duration: 1 }, 0)
        .fromTo(".hs-card", { outlineColor: "rgba(242,193,78,0)" }, { outlineColor: "rgba(242,193,78,1)", duration: 0.4 }, 0.3)
        .fromTo(".hs-back", { opacity: 0 }, { opacity: 1, duration: 0.35 }, 0.1)
        .fromTo(".hs-row.a", { xPercent: 0 }, { xPercent: -28, ease: "none", duration: 1.2 }, 0)
        .fromTo(".hs-row.b", { xPercent: -28 }, { xPercent: 0, ease: "none", duration: 1.2 }, 0);
    });
    return () => mm.revert();
  }, { scope: root });
  return (
    <section ref={root} className="hs">
      <div className="hs-back" aria-hidden="true">
        <div className="hs-row a">{Array.from({ length: 4 }, (_, k) => <span key={k}>You left early ·</span>)}</div>
        <div className="hs-row b">{Array.from({ length: 4 }, (_, k) => <span key={k}>You still arrived late ·</span>)}</div>
      </div>
      <div className="hs-card">{children}</div>
    </section>
  );
}

/** The study in four numbers: pinned in place, one big number at a time flips in, in story order,
    each with a sentence that says what it means. Scrolling back up flips them back. */
export function NumberRun() {
  const root = useRef<HTMLElement>(null);
  const STEPS = [
    { v: `${(PIPELINE.raw / 1e6).toFixed(1)}M`, c: "#F2C14E", h: "records", t: "MBTA train-event and ridership records from January–June 2023 and 2025 went into this study." },
    { v: `+${headline.ridersChange}%`, c: "#E8EAED", h: "more riders", t: `Daily gated entries rose from ${Math.round(headline.riders23).toLocaleString("en-US")} to ${Math.round(headline.riders25).toLocaleString("en-US")}. More people now feel every delay.` },
    { v: `${headline.wait23} → ${headline.wait25}`, c: LINE_COLOR.Blue, h: "minutes of average wait", t: "Across the four lines, trains came more often in 2025. That part of the story is good news." },
    { v: `+${headline.greenTrip}%`, c: LINE_COLOR.Green, h: "Green Line trip time", t: "The Green Line was the one line where trips got slower. That is where the rest of this site goes." },
  ];
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(`${MQ.motion} and (min-width: 900px)`, () => {
      const steps = gsap.utils.toArray<HTMLElement>(".nr-step", root.current);
      gsap.set(steps.slice(1), { yPercent: 100, opacity: 0 });
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: `+=${steps.length * 80}%`, pin: true, scrub: 0.5 } });
      steps.forEach((st, i) => {
        if (i > 0) {
          tl.to(steps[i - 1], { yPercent: -100, opacity: 0, duration: 0.5, ease: "power2.in" }, i)
            .to(st, { yPercent: 0, opacity: 1, duration: 0.5, ease: "power2.out" }, i + 0.25);
        }
      });
      tl.fromTo(".nr-fill", { scaleX: 0.25 }, { scaleX: 1, ease: "none", duration: steps.length - 0.5 }, 0.25);
    });
    return () => mm.revert();
  }, { scope: root });
  return (
    <section ref={root} className="nr" aria-label="The study in four numbers">
      <div className="nr-in">
        <p className="eyebrow">The study in four numbers</p>
        <div className="nr-stage">
          {STEPS.map((k, i) => (
            <div key={i} className="nr-step" style={{ ["--c" as string]: k.c }}>
              <span className="nr-i">{String(i + 1).padStart(2, "0")} / 04</span>
              <b className="nr-v">{k.v}</b>
              <p className="nr-h">{k.h}</p>
              <p className="nr-t">{k.t}</p>
            </div>
          ))}
        </div>
        <div className="nr-bar"><i className="nr-fill" /></div>
      </div>
    </section>
  );
}

/** The opening loader: a departures board counts to 100 while the page gets ready, then lifts away like a
    shutter. Shown on every visit, about 1.3 s. Skipped under reduced motion. */
export function Loader() {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (matchMedia(MQ.reduce).matches) { root.current?.remove(); return; }
    const n = { v: 0 };
    const out = root.current!.querySelector(".ld-n")!;
    const tl = gsap.timeline();
    tl.to(n, { v: 100, duration: 1.1, ease: "power2.inOut", onUpdate: () => { out.textContent = String(Math.round(n.v)).padStart(3, "0"); } })
      .to(".ld-bar i", { scaleX: 1, duration: 1.1, ease: "power2.inOut" }, 0)
      .fromTo(".ld-word span", { yPercent: 110 }, { yPercent: 0, stagger: 0.05, duration: 0.5, ease: "power3.out" }, 0.1)
      .to(".ld-word span", { yPercent: -110, stagger: 0.03, duration: 0.35, ease: "power2.in" }, 1.2)
      .to(root.current, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.7, ease: "expo.inOut" }, 1.35)
      .set(root.current, { display: "none" });
  }, { scope: root });
  return (
    <div ref={root} className="ld" aria-hidden="true">
      <p className="ld-word">{"A09 LINE".split("").map((c, i) => <span key={i}>{c === " " ? " " : c}</span>)}</p>
      <div className="ld-row"><span>Now boarding · Boston subway reliability</span><b className="ld-n">000</b></div>
      <div className="ld-bar"><i /></div>
    </div>
  );
}

/** The end of the line: a huge wordmark whose letters rise out of the ground as you reach the bottom. */
export function Wordmark() {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MQ.motion, () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom bottom", scrub: 0.6 } });
      tl.fromTo(".wm-train", { x: () => innerWidth }, { x: 0, ease: "power3.out", duration: 1 }, 0)
        .fromTo(".wm span", { yPercent: 100 }, { yPercent: 0, stagger: 0.06, ease: "power3.out", duration: 0.6 }, 0.35)
        .to(".wm-train .car-wins b", { scaleX: 0.15, duration: 0.25, ease: "power2.inOut" }, 1);
    });
    return () => mm.revert();
  }, { scope: root });
  return (
    <div ref={root} className="wm-wrap" aria-hidden="true">
      <div className="wm-stop">
        <div className="wm-train">
          <TrainCar color="#00843D" dest="Last stop · Thank you" lead />
          <TrainCar color="#3D6FD9" />
          <TrainCar color="#ED8B00" />
          <TrainCar color="#DA291C" />
        </div>
        <div className="mq-rails" />
      </div>
      <p className="wm">{"A09 LINE".split("").map((c, i) => <span key={i} style={{ color: ["#DA291C", "#ED8B00", "#3D6FD9", "#00843D"][i % 4] }}>{c === " " ? " " : c}</span>)}</p>
    </div>
  );
}
