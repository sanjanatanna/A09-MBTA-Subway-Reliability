"use client";
import { LINES, LINE_COLOR } from "@/lib/data";
import { useRide } from "./Ride";

/** A rail along the bottom of the screen with all four lines' trains running, and a bunched Green pair. */
export function TrackStrip() {
  const { idx, go, stops } = useRide();
  return (
    <>
      <div className="ride-btns">
        <button onClick={() => go(idx - 1)} disabled={idx === 0} aria-label="Previous stop">←</button>
        <button onClick={() => go(idx === stops.length - 1 ? 0 : idx + 1)} aria-label={idx === stops.length - 1 ? "Ride again" : "Next stop"} className="next">
          {idx === 0 ? "Board" : idx === stops.length - 1 ? "Ride again" : "Next stop"} →
        </button>
      </div>
      <div className="trackstrip" aria-hidden="true">
        <div className="ts-rail" />
        {LINES.map((l, i) => (
          <div key={l} className={`ts-train ts-${i}`} style={{ ["--c" as string]: LINE_COLOR[l] }}>
            <span /><span /><span />
          </div>
        ))}
        <div className="ts-train ts-4" style={{ ["--c" as string]: LINE_COLOR.Green }}><span /><span /></div>
        <div className="ts-ties" />
      </div>
    </>
  );
}
