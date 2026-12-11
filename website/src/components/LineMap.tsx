"use client";
import { useRide } from "./Ride";

/** Top bar drawn as a line diagram: every stop of the story is a station; a train marks where you are. */
export function LineMap() {
  const { idx, go, stops, openMap } = useRide();
  const n = stops.length;
  const pos = (i: number) => (i / (n - 1)) * 100;
  return (
    <nav aria-label="Stops on this ride" className="linemap">
      <button onClick={() => go(0)} className="linemap-logo" aria-label="Back to the platform">
        <span className="t-roundel">T</span>
        <span className="hidden sm:inline">A09 Line</span>
      </button>
      <div className="linemap-track">
        <div className="linemap-rail" />
        <div className="linemap-done" style={{ width: `${pos(idx)}%`, background: stops[idx].color }} />
        <ol className="contents">
          {stops.map((s, i) => (
            <li key={s.id} className="linemap-stop" style={{ left: `${pos(i)}%` }}>
              <button
                onClick={() => go(i)}
                aria-label={`Stop ${i + 1}: ${s.name}`}
                aria-current={i === idx ? "step" : undefined}
                className="linemap-dot"
                style={{ borderColor: i <= idx ? s.color : "#4A515C", background: i === idx ? s.color : "#111317" }}
              />
              <span className={`linemap-label${i === idx ? " on" : ""}`}>{s.name}</span>
            </li>
          ))}
        </ol>
        <div className="linemap-train" style={{ left: `${pos(idx)}%`, background: stops[idx].color }} aria-hidden="true" />
      </div>
      <button onClick={openMap} className="linemap-all" aria-label="Open the route map of all stops (M)">▦ <span className="hidden md:inline">All stops</span></button>
      <p className="linemap-count" aria-live="polite">
        <>Stop <b>{idx + 1}</b> of {n}</>
      </p>
    </nav>
  );
}
