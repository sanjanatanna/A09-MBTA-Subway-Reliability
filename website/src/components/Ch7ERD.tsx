"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { gsap, useGSAP, revealChildren, MQ, stopOf, ScrollTrigger } from "@/lib/motion";
import { ChapterHead } from "./ui";

const W = 4760, H = 5160;
const LEGEND = [
  { c: "#6E9BFF", t: "Raw → typed fact tables", d: "Six raw downloads typed into travel_times, headways and gated_entries." },
  { c: "#F2C14E", t: "Lookup tables", d: "Two lookups give every row the same place-xxx station ID." },
  { c: "#FF8C3C", t: "Analysis tables", d: "Eight tables answer the questions; headways_consistent rebuilds 2025 gaps the 2023 way (Q10–Q12)." },
];

/** The notebook's entity-relationship diagram, with pan and zoom. */
export function Ch7ERD() {
  const root = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [v, setV] = useState({ s: 0.2, x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);

  const fit = useCallback(() => {
    const b = box.current;
    if (!b) return;
    const s = Math.min(b.clientWidth / W, b.clientHeight / H);
    setV({ s, x: (b.clientWidth - W * s) / 2, y: (b.clientHeight - H * s) / 2 });
  }, []);
  useEffect(() => { fit(); addEventListener("resize", fit); return () => removeEventListener("resize", fit); }, [fit]);

  const zoomAt = (f: number, cx?: number, cy?: number) => {
    const b = box.current!;
    const px = cx ?? b.clientWidth / 2, py = cy ?? b.clientHeight / 2;
    setV((o) => {
      const s = Math.min(1.2, Math.max(0.05, o.s * f));
      const k = s / o.s;
      return { s, x: px - (px - o.x) * k, y: py - (py - o.y) * k };
    });
  };

  useEffect(() => {
    const b = box.current!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = b.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
    };
    b.addEventListener("wheel", wheel, { passive: false });
    return () => b.removeEventListener("wheel", wheel);
  }, []);

  useGSAP(
    () => {
      const mm = revealChildren(root.current!);
      mm.add(MQ.motion, () => {
        gsap.fromTo(
          ".erd-frame",
          { clipPath: "inset(0 0 100% 0)" },
          { clipPath: "inset(0 0 0% 0)", duration: 1.4, ease: "power3.inOut", scrollTrigger: { trigger: ".erd-frame", scroller: stopOf(root.current), start: "top 80%", once: true } }
        );
      });
      ScrollTrigger.refresh();
      return () => mm.revert();
    },
    { scope: root }
  );

  const key = (e: React.KeyboardEvent) => {
    const step = 60;
    if (e.key === "+" || e.key === "=") zoomAt(1.25);
    else if (e.key === "-") zoomAt(0.8);
    else if (e.key === "0") fit();
    else if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      e.stopPropagation();
      setV((o) => ({ ...o, x: o.x + (e.key === "ArrowLeft" ? step : e.key === "ArrowRight" ? -step : 0), y: o.y + (e.key === "ArrowUp" ? step : e.key === "ArrowDown" ? -step : 0) }));
    } else return;
  };

  return (
    <section id="erd" ref={root} className="scroll-mt-16 border-y border-rule bg-ink-2 py-20">
      <div className="mx-auto max-w-[110rem] px-6 md:px-12 2xl:px-16">
        <ChapterHead n="05" kicker="Database structure · entity-relationship diagram" title="One station key ties service to ridership.">
          The full ERD from our notebook. Drag to pan, scroll or pinch to zoom, or use the buttons. Every table and every join we used is on it.
        </ChapterHead>

        <div className="mt-10 grid gap-8 xl:grid-cols-[1fr_320px]">
          <div data-reveal className="erd-frame">
            <div className="erd-tools">
              <button onClick={() => zoomAt(0.8)} aria-label="Zoom out">−</button>
              <button onClick={() => zoomAt(1.25)} aria-label="Zoom in">+</button>
              <button onClick={fit}>Fit</button>
              <button onClick={() => setV({ s: 0.4, x: 0, y: 0 })}>Read</button>
              <span className="ml-auto text-xs text-dim">{Math.round(v.s * 100)}%</span>
            </div>
            <div
              ref={box}
              data-nowheel
              tabIndex={0}
              role="img"
              aria-label="Entity-relationship diagram: six raw tables feed three typed fact tables (travel_times, headways, gated_entries), two lookup tables map stops and station names to one station ID, and eight analysis tables are built from the facts."
              onKeyDown={key}
              className="erd-view"
              onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y }; }}
              onPointerMove={(e) => { const d = drag.current; if (d) setV((o) => ({ ...o, x: d.vx + e.clientX - d.x, y: d.vy + e.clientY - d.y })); }}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="./erd.png" alt="" width={W} height={H} draggable={false} style={{ transform: `translate(${v.x}px, ${v.y}px) scale(${v.s})` }} />
            </div>
          </div>

          <div data-reveal className="space-y-6">
            {LEGEND.map((l) => (
              <div key={l.t} className="border-l-4 pl-4" style={{ borderColor: l.c }}>
                <p className="font-semibold">{l.t}</p>
                <p className="mt-1 text-sm leading-relaxed text-mute">{l.d}</p>
              </div>
            ))}
            <div className="rounded-lg border border-rule bg-panel p-4 text-sm leading-relaxed text-mute">
              <p className="font-semibold text-fog">How to read it</p>
              <p className="mt-2">
                <b className="text-fog">PK</b> = the columns a table is grouped by; <b className="text-fog">FK</b> = the columns it joins on. These are
                logical keys: BigQuery doesn’t enforce them. Crow’s-foot ends show “many”; a circle means optional, because filters or a LEFT JOIN can
                leave no match.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
