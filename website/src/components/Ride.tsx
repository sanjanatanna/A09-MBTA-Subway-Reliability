"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger, MQ } from "@/lib/motion";

/* The site is one continuous page. Lenis gives the scroll its glide; GSAP ScrollTrigger drives every
   scroll-linked effect. The line map at the top follows where you are and jumps you to any section. */

export type StopDef = { id: string; name: string; color: string; teaser?: string; part?: string; bare?: boolean; node: React.ReactNode };
type Ctx = { idx: number; go: (i: number) => void; stops: { id: string; name: string; color: string; part?: string; teaser?: string }[]; openMap: () => void };
const RideCtx = createContext<Ctx | null>(null);
export const useRide = () => useContext(RideCtx)!;

let lenis: Lenis | null = null;
/** The section a link points at (#dashboards), read before the page's own tracking rewrites the address. */
let entryHash: string | null = typeof location !== "undefined" ? location.hash.slice(1) : null;
/** Glide to an element (or a y position) on the page. */
export function scrollToTarget(t: HTMLElement | number, instant = false) {
  const off = -58;
  if (lenis) lenis.scrollTo(t, { offset: typeof t === "number" ? 0 : off, duration: instant ? 0 : 1.4, immediate: instant });
  else window.scrollTo({ top: typeof t === "number" ? t : t.getBoundingClientRect().top + scrollY + off, behavior: instant ? "auto" : "smooth" });
}

/** Where a jump to a section should stop so its main content is fully in frame:
    the dashboard stop lands after its slide-in (end of its pin), the trip calculator lands on the calculator itself. */
function landing(el: HTMLElement): HTMLElement | number {
  const dash = el.querySelector<HTMLElement>(".dash-stop");
  if (dash) {
    const st = ScrollTrigger.getAll().find((t) => t.trigger === dash && t.pin);
    return st ? Math.ceil(st.end) + 2 : dash;
  }
  const calc = el.querySelector<HTMLElement>(".tc-grid");
  if (calc) return calc;
  return el;
}

export function Ride({ stops, children }: { stops: StopDef[]; children?: React.ReactNode }) {
  const [idx, setIdx] = useState(0);
  const [map, setMap] = useState(false);
  const cur = useRef(0);
  const secEl = (i: number) => document.getElementById(`sec-${stops[i].id}`) as HTMLElement;

  const go = useCallback((to: number) => {
    if (to < 0 || to >= stops.length) return;
    scrollToTarget(landing(secEl(to)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stops]);

  /* Smooth scroll, kept in step with ScrollTrigger. Reduced motion keeps the browser's own scroll. */
  useEffect(() => {
    if (!matchMedia(MQ.motion).matches) return;
    lenis = new Lenis({ lerp: 0.08, wheelMultiplier: 0.7, touchMultiplier: 1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    // Scroll speed leans the big type and the line cards, then they settle back upright.
    const skew = gsap.quickTo(document.documentElement, "--skew", { duration: 0.5, ease: "power3.out" });
    lenis.on("scroll", (l: Lenis) => skew(gsap.utils.clamp(-7, 7, l.velocity * 0.18)));
    const tick = (t: number) => lenis?.raf(t * 1000);
    gsap.ticker.add(tick);
    /* One gesture = one screen. A wheel/trackpad gesture (momentum included) or ↓ / ↑ / PageDown / PageUp / Space
       glides to the next stopping point, so pinned scenes always play one whole panel per step and nothing
       is left half-loaded or flung past. Stopping points: each pinned scene's start, its panels and its end;
       every section's top; and screen-sized steps through long sections. */
    const points = () => {
      const vh = innerHeight, max = document.documentElement.scrollHeight - vh, pts: number[] = [0, max];
      const pins = ScrollTrigger.getAll().filter((t) => t.pin).map((t) => [t.start, t.end] as [number, number]);
      const pinPts = new Set<number>();
      pins.forEach(([a, b]) => { const k = Math.max(1, Math.round((b - a) / (vh * 0.85))); for (let i = 0; i <= k; i++) { const q = Math.round(a + ((b - a) * i) / k); pts.push(q); pinPts.add(q); } });
      stops.forEach((_, i) => { const el = secEl(i); if (el) pts.push(el.getBoundingClientRect().top + scrollY - 58); });
      pts.sort((x, y) => x - y);
      const out: number[] = [];
      pts.forEach((p) => {
        p = Math.max(0, Math.min(max, Math.round(p)));
        const last = out[out.length - 1];
        if (last === undefined) { out.push(p); return; }
        const inPin = pins.some(([a, b]) => p > a + 2 && last < b - 2);
        if (!inPin && p - last > vh * 0.95) { const k = Math.ceil((p - last) / (vh * 0.85)); for (let i = 1; i < k; i++) out.push(Math.round(last + ((p - last) * i) / k)); }
        if (p - out[out.length - 1] > vh * 0.2) out.push(p);
        else if (pinPts.has(p) && !pinPts.has(out[out.length - 1])) out[out.length - 1] = p;
      });
      return out;
    };
    let busy = false, lastWheel = 0, acc = 0, fired = false;
    const step = (dir: 1 | -1) => {
      if (!lenis) return;
      const cur = lenis.targetScroll ?? scrollY, pts = points();
      const to = dir > 0 ? pts.find((p) => p > cur + 4) : [...pts].reverse().find((p) => p < cur - 4);
      if (to === undefined) return;
      busy = true;
      lenis.scrollTo(to, { duration: 0.9, easing: (t: number) => 1 - Math.pow(1 - t, 3), onComplete: () => { busy = false; } });
      setTimeout(() => { busy = false; }, 1100);
    };
    /* A gesture is a run of wheel events with no pause longer than 200 ms (a trackpad's momentum tail included).
       It moves one step as soon as it adds up to a small distance, however gently or hard it starts, and never more. */
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      if ((e.target as Element)?.closest?.("[data-nowheel]")) return;
      e.preventDefault(); e.stopImmediatePropagation();
      const now = performance.now();
      if (now - lastWheel > 200) { acc = 0; fired = false; }
      lastWheel = now;
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      if (acc !== 0 && Math.sign(dy) !== Math.sign(acc)) { acc = 0; fired = false; }
      acc += dy;
      if (fired || busy || Math.abs(acc) < 10) return;
      fired = true;
      step(acc > 0 ? 1 : -1);
    };
    const onStepKey = (e: KeyboardEvent) => {
      const t = e.target as Element;
      if (t?.closest?.("input, textarea, select, button, [contenteditable]") && e.key === " ") return;
      if (t?.closest?.("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      const down = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey);
      const up = e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey);
      if (!down && !up) return;
      e.preventDefault();
      if (!busy) step(down ? 1 : -1);
    };
    addEventListener("wheel", onWheel, { capture: true, passive: false });
    addEventListener("keydown", onStepKey);
    const h = entryHash ?? "";
    // A link to a section (#dashboards) lands there once the page has laid out its pinned scenes; it re-checks
    // once more after late layout changes, unless the visitor has already moved.
    let touched = false;
    const touch = () => { touched = true; };
    ["wheel", "keydown", "pointerdown", "touchstart"].forEach((t) => addEventListener(t, touch, { capture: true, passive: true, once: true }));
    const land = () => {
      if (!h || touched) return;
      const el = document.getElementById(`sec-${h}`) ?? document.getElementById(h);
      if (!el) return;
      ScrollTrigger.refresh();
      const t = landing(el), y = typeof t === "number" ? t : t.getBoundingClientRect().top + scrollY - 58;
      scrollToTarget(y, true);
    };
    const l1 = setTimeout(land, 1200), l2 = setTimeout(land, 2600), l3 = setTimeout(() => { land(); entryHash = null; }, 4500);
    return () => { clearTimeout(l1); clearTimeout(l2); clearTimeout(l3); ["wheel", "keydown", "pointerdown", "touchstart"].forEach((t) => removeEventListener(t, touch, { capture: true })); removeEventListener("wheel", onWheel, { capture: true }); removeEventListener("keydown", onStepKey); gsap.ticker.remove(tick); lenis?.destroy(); lenis = null; };
  }, []);

  /* Which section is on screen: drives the line map and the address bar. */
  useEffect(() => {
    const ts = stops.map((s, i) =>
      ScrollTrigger.create({
        trigger: secEl(i),
        start: "top 45%",
        end: "bottom 45%",
        onToggle: (self) => {
          if (!self.isActive || cur.current === i) return;
          cur.current = i;
          setIdx(i);
          try { history.replaceState(null, "", i ? `#${s.id}` : location.pathname + location.search); } catch {}
        },
      })
    );
    const onLoad = () => ScrollTrigger.refresh();
    addEventListener("load", onLoad);
    const t = setTimeout(onLoad, 800);
    return () => { ts.forEach((x) => x.kill()); removeEventListener("load", onLoad); clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stops]);

  /* The same scroll motion on every chapter, so the whole page moves like the opening does:
     - the chapter title slides up out of a mask, and its huge outlined number drifts behind it;
     - each block under the title opens like a train window (clipped, then full) as it arrives;
     - the page background shifts to a tint of the current part's line colour.
     All of it is scrubbed: scrolling back up rewinds it. */
  useEffect(() => {
    if (!matchMedia(MQ.motion).matches) return;
    const TINT: Record<string, string> = { Why: "#1B1314", How: "#1B1710", What: "#10151F", Tools: "#141B28", "Now what": "#1A1810" };
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".ch-head").forEach((h) => {
        const line = h.querySelector(".ch-line");
        gsap.fromTo(line, { yPercent: 115, skewY: 5 }, { yPercent: 0, skewY: 0, ease: "power2.out", scrollTrigger: { trigger: h, start: "top 92%", end: "top 55%", scrub: 0.5 } });
      });
      stops.forEach((st, i) => {
        if (!st.part) return;
        ScrollTrigger.create({ trigger: secEl(i), start: "top 50%", end: "bottom 50%", onToggle: (self) => { if (self.isActive) document.body.style.setProperty("--page", TINT[st.part!] ?? "#111317"); } });
      });
      ScrollTrigger.create({ trigger: secEl(0), start: "top top", end: "bottom 50%", onToggle: (self) => { if (self.isActive) document.body.style.setProperty("--page", "#111317"); } });
    });
    const t = setTimeout(() => ScrollTrigger.refresh(), 300);
    return () => { clearTimeout(t); ctx.revert(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stops]);

  /* In-page links and keys. Up/down/space scroll as on any site; → and ← jump a whole section. */
  useEffect(() => {
    const typing = (t: EventTarget | null) => !!(t as Element)?.closest?.("input, textarea, select, [contenteditable]");
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "m" || e.key === "M") setMap((m) => !m);
      else if (e.key === "ArrowRight") { e.preventDefault(); go(cur.current + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(cur.current - 1); }
    };
    const toId = (id: string) => {
      const si = stops.findIndex((s) => s.id === id);
      const el = si >= 0 ? secEl(si) : document.getElementById(id);
      if (el) scrollToTarget(landing(el));
    };
    const onGoto = (e: Event) => toId((e as CustomEvent<string>).detail);
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element)?.closest?.("a[href^='#']") as HTMLAnchorElement | null;
      const id = a?.getAttribute("href")?.slice(1);
      if (!id) return;
      e.preventDefault();
      toId(id);
    };
    addEventListener("keydown", onKey);
    addEventListener("ride-goto", onGoto);
    document.addEventListener("click", onClick);
    return () => { removeEventListener("keydown", onKey); removeEventListener("ride-goto", onGoto); document.removeEventListener("click", onClick); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go]);

  const nav = stops.map(({ id, name, color, part, teaser }) => ({ id, name, color, part, teaser }));
  const pick = (i: number) => { setMap(false); go(i); };
  return (
    <RideCtx.Provider value={{ idx, go, stops: nav, openMap: () => setMap(true) }}>
      {children}
      <main className="site">
        {stops.map((s) => (
          <div key={s.id} id={`sec-${s.id}`} className={`sec${s.bare ? " bare" : ""}`} style={{ ["--c" as string]: s.color }} aria-label={s.name}>
            {s.node}
          </div>
        ))}
      </main>
      {map && <RouteMap stops={stops} idx={idx} onPick={pick} onClose={() => setMap(false)} />}
    </RideCtx.Provider>
  );
}

function RouteMap({ stops, idx, onPick, onClose }: { stops: StopDef[]; idx: number; onPick: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", k);
    ref.current?.querySelector<HTMLButtonElement>(".rm-stop.on")?.focus();
    if (!matchMedia(MQ.reduce).matches && ref.current) {
      gsap.fromTo(ref.current, { clipPath: "circle(0% at 50% 0%)" }, { clipPath: "circle(150% at 50% 0%)", duration: 0.55, ease: "power3.out" });
      gsap.fromTo(ref.current.querySelectorAll(".rm-stop"), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, stagger: 0.035, delay: 0.15, ease: "power3.out" });
    }
    return () => removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div ref={ref} className="routemap" role="dialog" aria-modal="true" aria-label="Route map: all stops" data-nowheel>
      <div className="mx-auto flex max-w-[110rem] items-end justify-between gap-6 px-6 md:px-12">
        <div>
          <p className="eyebrow">Route map</p>
          <p className="display mt-2 text-4xl sm:text-5xl">Where do you want to get off?</p>
        </div>
        <button onClick={onClose} className="rm-close">Close · Esc</button>
      </div>
      <ol className="rm-grid mx-auto max-w-[110rem] px-6 md:px-12">
        {stops.map((s, i) => (
          <li key={s.id}>
            <button onClick={() => onPick(i)} className={`rm-stop${i === idx ? " on" : ""}`} style={{ ["--c" as string]: s.color }}>
              <span className="rm-dot">{i || "▸"}</span>
              <span className="block">
                <span className="block text-xs text-dim">{i ? `Stop ${i}` : "Start"}{i === idx ? " · you are here" : ""}</span>
                <span className="display mt-1 block text-2xl">{s.name}</span>
                {s.teaser && <span className="mt-2 block text-[0.95rem] leading-snug text-mute">{s.teaser}</span>}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mx-auto mt-8 max-w-[110rem] px-6 text-sm text-dim md:px-12">Keys: → / ← next and previous · 0–9 jump to a stop · M route map</p>
    </div>
  );
}
