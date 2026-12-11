import { LINES, LINE_COLOR } from "@/lib/data";

export function Footer() {
  return (
    <footer className="border-t border-rule">
      <div className="flex h-2">{LINES.map((l) => <span key={l} className="flex-1" style={{ background: LINE_COLOR[l] }} />)}</div>
      <div className="mx-auto grid max-w-[110rem] gap-10 px-6 py-16 text-sm text-mute md:grid-cols-3 md:px-12 2xl:px-16">
        <div>
          <p className="display text-2xl text-fog">Assessing MBTA Subway Reliability</p>
          <p className="mt-3">BA777 · Team A09: Sanjana Tanna, Chenxi Wu, Xiaoquan Dai, Lujia Shao, Fan-Yu Chiu</p>
        </div>
        <div>
          <p className="font-semibold text-fog">Data</p>
          <p className="mt-3">MBTA open data portal: rapid-transit travel times, headways and gated station entries, January–June 2023 and 2025. Analysed in BigQuery; every figure here is read from the same extract as our Tableau dashboard.</p>
        </div>
        <div>
          <p className="font-semibold text-fog">AI-built</p>
          <p className="mt-3">This front end was built with AI assistance from our team’s analysis, data and prompts.</p>
        </div>
      </div>
    </footer>
  );
}
