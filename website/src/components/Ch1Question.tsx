"use client";
import { useRef } from "react";
import { useGSAP } from "@/lib/motion";
import { revealChildren } from "@/lib/motion";
import { headline, fmt } from "@/lib/data";
import { CountUp } from "./CountUp";
import { ChapterHead } from "./ui";

const QUESTIONS = [
  { q: "Did waits and trip times improve?", to: "compare" },
  { q: "Which line is falling behind?", to: "lines" },
  { q: "Where do the most riders lose time?", to: "stations" },
  { q: "What should the MBTA do first?", to: "findings" },
];

export function Ch1Question() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => { const mm = revealChildren(root.current!); return () => mm.revert(); }, { scope: root });

  return (
    <section id="question" ref={root} className="mx-auto max-w-[110rem] scroll-mt-16 px-6 py-20 md:px-12 2xl:px-16 md:py-24">
      <ChapterHead n="03" kicker="The question" title={<>More riders are back, so every minute of unreliable service costs more.</>}>
        Between January–June 2023 and January–June 2025 the MBTA carried out major track work across the subway. We compare the two periods on four
        lines and seven routes to ask what changed for riders.
      </ChapterHead>

      <div className="mt-20 grid gap-px overflow-hidden rounded-2xl border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-4">
        <Kpi value={headline.riders25} format={(n) => fmt.int(n)} label="daily gated entries, 2025" note={`up ${headline.ridersChange}% from ${fmt.int(headline.riders23)}`} />
        <Kpi value={headline.wait25} format={(n) => `${n.toFixed(1)} min`} label="average wait between trains" note={`${headline.wait23} min in 2023`} />
        <Kpi value={headline.gap25} format={(n) => `${n.toFixed(1)}%`} label="of waits were service gaps" note={`${headline.gap23}% in 2023`} />
        <Kpi value={headline.greenTrip} format={(n) => `+${n.toFixed(1)}%`} label="Green Line trip time" note="the only line that got slower" accent />
      </div>

      <div className="mt-24 grid gap-10 md:grid-cols-[1fr_1.4fr]">
        <p data-reveal className="display text-3xl leading-tight text-mute">
          Four questions a service planner would ask, answered in order.
        </p>
        <ol className="divide-y divide-rule border-y border-rule">
          {QUESTIONS.map((x, i) => (
            <li key={x.q} data-reveal>
              <a href={`#${x.to}`} className="group flex items-baseline gap-6 py-5 text-xl transition-colors hover:text-white">
                <span className="w-8 text-sm text-dim">0{i + 1}</span>
                <span className="flex-1">{x.q}</span>
                <span className="text-dim transition-transform group-hover:translate-x-1" aria-hidden>
                  →
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Kpi({ value, format, label, note, accent }: { value: number; format: (n: number) => string; label: string; note: string; accent?: boolean }) {
  return (
    <div data-reveal className="bg-ink-2 p-7">
      <CountUp value={value} format={format} className={`display block text-5xl ${accent ? "text-red-t" : ""}`} />
      <p className="mt-4 font-semibold">{label}</p>
      <p className="mt-1 text-sm text-mute">{note}</p>
    </div>
  );
}
