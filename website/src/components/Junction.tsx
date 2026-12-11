"use client";
import { useRef } from "react";
import { gsap, useGSAP, MQ } from "@/lib/motion";
import { TrainCar } from "./Train";

export type Panel = { k?: string; big: string; sub?: string; c?: string };
type Mode = "right" | "left" | "zoom" | "diagonal";

/** A part break where the scroll stops going down and goes somewhere else:
    - right: the page slides sideways, panels come in from the right, a train runs along the bottom;
    - left: the same, but everything travels the other way;
    - zoom: you fly forward through each panel, the next one rushes out of the distance;
    - diagonal: the camera follows a subway-map line down and across the screen, stop by stop.
    Pinned while it plays; scrolling back up rewinds it. Phones and reduced motion get the panels stacked. */
export function Junction({ mode, color, panels }: { mode: Mode; color: string; panels: Panel[] }) {
  const root = useRef<HTMLElement>(null);
  const n = panels.length;
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(`${MQ.motion} and (min-width: 900px)`, () => {
      const el = root.current!;
      const track = el.querySelector<HTMLElement>(".jn-track")!;
      const items = gsap.utils.toArray<HTMLElement>(".jn-p", el);
      const st = { trigger: el, start: "top top", end: () => `+=${(n - 1) * innerHeight * 0.9}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 };
      if (mode === "right" || mode === "left") {
        const dist = () => (n - 1) * innerWidth;
        const tl = gsap.timeline({ scrollTrigger: st });
        tl.fromTo(track, { x: () => (mode === "right" ? 0 : -dist()) }, { x: () => (mode === "right" ? -dist() : 0), ease: "none" }, 0);
        const train = el.querySelector<HTMLElement>(".jn-train");
        if (train) tl.fromTo(train, { x: () => (mode === "right" ? -train.offsetWidth : innerWidth) }, { x: () => (mode === "right" ? innerWidth : -train.offsetWidth), ease: "none" }, 0);
        items.forEach((p) => {
          const big = p.querySelector(".jn-big");
          // the big words lag a little behind the panel, so the layers part as they slide
          tl.fromTo(big, { xPercent: mode === "right" ? 18 : -18 }, { xPercent: mode === "right" ? -18 : 18, ease: "none" }, 0);
        });
      } else if (mode === "zoom") {
        gsap.set(items.slice(1), { scale: 0.25, opacity: 0 });
        const tl = gsap.timeline({ scrollTrigger: st });
        items.forEach((p, i) => {
          if (i === n - 1) return;
          // the current panel flies past you and is gone before the next one arrives from the distance
          tl.to(p, { scale: 4, opacity: 0, ease: "power2.in", duration: 0.45 }, i)
            .fromTo(items[i + 1], { scale: 0.25, opacity: 0 }, { scale: 1, opacity: 1, ease: "power2.out", duration: 0.55, immediateRender: false }, i + 0.45)
            .to(el.querySelector(".jn-ring"), { scale: 1 + (i + 1) * 2.2, ease: "none", duration: 1 }, i);
        });
      } else {
        const tl = gsap.timeline({ scrollTrigger: st });
        tl.fromTo(track, { x: 0, y: 0 }, { x: () => -(n - 1) * innerWidth * 0.62, y: () => -(n - 1) * innerHeight * 0.78, ease: "none" }, 0)
          .fromTo(el.querySelector(".jn-path"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none" }, 0);
      }
    });
    return () => mm.revert();
  }, { scope: root });

  return (
    <section ref={root} className={`jn jn-${mode}`} style={{ ["--c" as string]: color, ["--n" as string]: n }} aria-label={panels[0].big}>
      {mode === "zoom" && <div className="jn-ring" aria-hidden="true" />}
      <div className="jn-track">
        {mode === "diagonal" && (
          <svg className="jn-map" aria-hidden="true" viewBox={`0 0 ${(n - 1) * 62 + 100} ${(n - 1) * 78 + 100}`} preserveAspectRatio="none">
            <path className="jn-path" pathLength={1} d={`M50 50 ${panels.map((_, i) => `L${50 + i * 62} ${50 + i * 78}`).join(" ")}`} />
          </svg>
        )}
        {panels.map((p, i) => (
          <div key={i} className="jn-p" style={{ ["--i" as string]: i, ...(p.c ? { ["--pc" as string]: p.c } : {}) }}>
            {mode === "diagonal" && <span className="jn-stop" aria-hidden="true" />}
            {p.k && <p className="jn-k">{p.k}</p>}
            <p className="jn-big">{p.big}</p>
            {p.sub && <p className="jn-sub">{p.sub}</p>}
          </div>
        ))}
      </div>
      {(mode === "right" || mode === "left") && (
        <div className="jn-line" aria-hidden="true">
          <div className={`jn-train${mode === "left" ? " rev" : ""}`}>
            <TrainCar color={color} dest={panels[0].big} lead />
            <TrainCar color={color} />
            <TrainCar color={color} />
          </div>
          <div className="mq-rails" />
        </div>
      )}
      <p className="jn-hint" aria-hidden="true">{mode === "right" ? "Keep scrolling →" : mode === "left" ? "← Keep scrolling" : mode === "zoom" ? "Keep scrolling to go deeper" : "Keep scrolling ↘"}</p>
    </section>
  );
}
