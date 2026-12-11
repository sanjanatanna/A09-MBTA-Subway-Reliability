"use client";
import { LINE_COLOR, LINE_TEXT, type LineName } from "@/lib/data";

export function ChapterHead({ n, kicker, title, children }: { n: string; kicker: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="ch-head relative max-w-4xl">
      <span className="ch-num" aria-hidden="true">{n}</span>
      <p className="ch-kick eyebrow">
        <span className="mr-3 text-fog">{n}</span>
        {kicker}
      </p>
      <h2 className="ch-title display mt-5 text-4xl leading-[1.05] sm:text-5xl md:text-6xl">
        <span className="ch-mask"><span className="ch-line">{title}</span></span>
      </h2>
      {children && (
        <div data-reveal className="mt-6 max-w-3xl text-lg leading-relaxed text-[#C9CED5] xl:text-xl">
          {children}
        </div>
      )}
    </div>
  );
}

/** MBTA-style roundel button used to pick a line everywhere on the page. */
export function LinePicker({
  value,
  onChange,
  lines,
  label,
}: {
  value: LineName;
  onChange: (l: LineName) => void;
  lines: LineName[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {lines.map((l) => {
        const on = l === value;
        return (
          <button
            key={l}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(l)}
            className="flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors"
            style={{
              borderColor: on ? LINE_COLOR[l] : "#2B3038",
              background: on ? LINE_COLOR[l] : "transparent",
              color: on ? "#FFFFFF" : LINE_TEXT[l],
            }}
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: on ? "#FFFFFF" : LINE_COLOR[l] }} />
            {l} Line
          </button>
        );
      })}
    </div>
  );
}

export function Delta({ v, unit = "%", goodIfDown = true, dp = 1 }: { v: number; unit?: string; goodIfDown?: boolean; dp?: number }) {
  const better = goodIfDown ? v < 0 : v > 0;
  const same = Math.abs(v) < 0.05;
  return (
    <span className={`font-semibold ${same ? "text-mute" : better ? "text-green-t" : "text-red-t"}`}>
      {v > 0 ? "+" : v < 0 ? "−" : ""}
      {Math.abs(v).toFixed(dp)}
      {unit}
      <span className="sr-only">{same ? " (about the same)" : better ? " (better)" : " (worse)"}</span>
    </span>
  );
}

export const LINKS = {
  tableau: "https://public.tableau.com/app/profile/fan.yu.chiu8158/viz/A09-MBTA-Dashboard/1_Howreliabilitychanged",
  colab: "https://colab.research.google.com/drive/1XIfLT5cCJ37RIz1EuX9dyR7LI9mFhAfh?usp=sharing",
};

/** Buttons to the live Tableau dashboard and the Colab notebook (open in a new tab). */
export function ProjectLinks({ only, small }: { only?: "tableau" | "colab"; small?: boolean }) {
  const items = [
    { k: "tableau" as const, label: "Open the live Tableau dashboard", sub: "Tableau Public", icon: "▦" },
    { k: "colab" as const, label: "Open our Colab notebook", sub: "Google Colab · SQL + analysis", icon: "</>" },
  ].filter((i) => !only || i.k === only);
  return (
    <div className="flex flex-wrap gap-3">
      {items.map((i) => (
        <a key={i.k} href={LINKS[i.k]} target="_blank" rel="noopener noreferrer" className={`proj-link${small ? " small" : ""}`}>
          <span className="proj-icon" aria-hidden="true">{i.icon}</span>
          <span>
            <span className="block font-semibold text-fog">{i.label}</span>
            {!small && <span className="block text-xs text-dim">{i.sub} · opens in a new tab</span>}
          </span>
          <span aria-hidden="true" className="ml-1 text-gold">↗</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ))}
    </div>
  );
}
