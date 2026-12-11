import { StoreProvider } from "@/components/store";
import { Ride, type StopDef } from "@/components/Ride";
import { LineMap } from "@/components/LineMap";
import { Ch1Question } from "@/components/Ch1Question";
import { Ch2Compare } from "@/components/Ch2Compare";
import { Ch3Lines } from "@/components/Ch3Lines";
import { Ch4Stations } from "@/components/Ch4Stations";
import { Ch5Impact } from "@/components/Ch5Impact";
import { DashStop } from "@/components/ChDashboards";
import { Ch6Method } from "@/components/Ch6Method";
import { Ch7ERD } from "@/components/Ch7ERD";
import { Ch8Findings } from "@/components/Ch8Findings";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { TripCalc } from "@/components/TripCalc";
import { ChRoute } from "@/components/ChRoute";
import { Junction } from "@/components/Junction";
import { headline, score, LINES } from "@/lib/data";
import { Statement, LinesRail, HeroStage, NumberRun, Loader, Wordmark } from "@/components/Scrolly";

const R = "#DA291C", O = "#ED8B00", B = "#3D6FD9", G = "#00843D";

/* One continuous page, told in the order of the talk: Why → How → What → Tools → Now what.
   Between chapters, scroll-driven set pieces carry you on: sliding type, a statement that lights up word by
   word, and a sideways rail of the four lines. */
const Y = "#F2C14E";
const GT = "#3FBF7F";
const pctf = (v: number) => `${v > 0 ? "+" : "\u2212"}${Math.abs(v).toFixed(1)}%`;
const words = (t: string, hi: Record<string, string> = {}) => t.split(" ").map((w) => ({ w, c: hi[w.replace(/[.,]/g, "")] }));

const STOPS: StopDef[] = [
  { id: "platform", name: "The platform", color: Y, node: <><HeroStage><Hero /></HeroStage><NumberRun /></> },
  { id: "route", name: "The route", color: Y, node: <><Statement eyebrow="In one sentence" words={words("Boston’s subway got faster. Waits fell on Red, Orange and Blue. But the Green Line got slower, bunching grew on every line, and busy downtown stations pay the price.", { faster: Y, Green: GT, Line: GT, slower: "#FF8F87", bunching: "#FF8F87" })} /><ChRoute /></> },
  { id: "question", part: "Why", teaser: "More riders are back, so every lost minute costs more", name: "Why it matters", color: R, node: <><Junction mode="right" color="#FF6B5E" panels={[
      { k: "Part 1", big: "Why it matters" },
      { k: "Every weekday", big: Math.round(headline.riders25).toLocaleString("en-US"), sub: "fare-gate entries on the subway each day, Jan\u2013Jun 2025" },
      { k: "A service gap", big: "1.5\u00d7", sub: "a wait 1.5 times longer than usual. Riders remember these, not the average." },
      { k: "Our question", big: "Did the track work make the subway reliable?" },
    ]} /><Ch1Question /></> },
  { id: "method", part: "How", teaser: "From 138.7 million records to four honest measures", name: "Method", color: O, node: <><Junction mode="zoom" color="#FFAA3D" panels={[
      { k: "Part 2", big: "How we measured it" },
      { k: "Before and after", big: "2023 vs 2025", sub: "January\u2013June of each year, either side of the 2024 track work" },
      { k: "In BigQuery", big: "6 \u2192 3 tables", sub: "six raw tables, all text, cleaned into three fact tables" },
      { k: "One fair rule", big: "Same definition", sub: "both years measured with one headway rule, so the comparison is fair" },
    ]} /><Ch6Method /></> },
  { id: "erd", part: "How", teaser: "One station key ties service to ridership", name: "Data model", color: O, node: <Ch7ERD /> },
  { id: "compare", part: "What", teaser: "Waits, trip times, gaps and buffer: 2023 vs 2025", name: "2023 vs 2025", color: B, node: <><Junction mode="diagonal" color="#7FA6FF" panels={[
      { k: "Part 3", big: "What changed" },
      ...LINES.map((l) => ({ k: `${l} Line \u00b7 trip time`, big: pctf(score(l, "Trip time").change), c: ({ Red: "#FF6B5E", Orange: "#FFAA3D", Blue: "#7FA6FF", Green: "#3FBF7F" } as Record<string, string>)[l], sub: score(l, "Trip time").change > 0 ? "slower than in 2023: the only line that lost time" : "faster than in 2023 on the same station pairs" })),
    ]} /><LinesRail /><Ch2Compare /></> },
  { id: "lines", part: "What", teaser: "Hour by hour, line by line", name: "Four lines", color: B, node: <Ch3Lines /> },
  { id: "stations", part: "What", teaser: "The stations where riders lose the most time", name: "Lost time", color: B, node: <Ch4Stations /> },
  { id: "impact", part: "What", teaser: "Busy downtown stops carry the cost of bunching", name: "Who pays", color: B, node: <Ch5Impact /> },
  { id: "your-trip", part: "What", teaser: "Your station, your line, your time: what bunching costs you", name: "Your trip", color: B, node: <TripCalc /> },
  { id: "dashboards", part: "Tools", teaser: "Everything so far in one interactive view", name: "Dashboard", color: G, bare: true, node: <><DashStop /></> },
  { id: "findings", part: "Now what", teaser: "What to fix next, and what the data can\u2019t tell us", name: "What to do", color: Y, node: <><Junction mode="left" color="#F2C14E" panels={[
      { k: "Part 5", big: "What to do next" },
      { k: "Start here", big: "North Station", sub: `${headline.worstStationLoss} rider-hours lost a day to bunched trains, the most of any station` },
      { k: "Then", big: "The Green Line", sub: `the only line where trips got slower (+${headline.greenTrip}%), worst on the C branch` },
      { k: "Everywhere", big: "Even spacing", sub: "bunching\u2019s share of the wait rose on all four lines" },
    ]} /><Statement eyebrow="Part 5 · Now what" words={words("Faster is done. Dependable is next: fix bunching on the Green Line and in the downtown hubs where the most riders lose the most time.", { Dependable: Y, Green: GT, Line: GT, bunching: "#FF8F87" })} /><Ch8Findings /><Footer /><Wordmark /></> },
];

export default function Page() {
  return (
    <StoreProvider>
      <Loader />
      <Ride stops={STOPS}>
        <LineMap />
      </Ride>
    </StoreProvider>
  );
}
