import raw from "@/data/mbta.json";

/* Every number on the site comes from the A09 Tableau extract (BigQuery dataset a09-b77.mbta),
   exported once to src/data/mbta.json. Nothing here is typed in by hand except text. */

export type LineName = "Red" | "Orange" | "Blue" | "Green";
export type Year = 2023 | 2025;

export const LINES: LineName[] = ["Red", "Orange", "Blue", "Green"];

/** Official MBTA colours (fill) and a lighter tint for small text on charcoal. */
export const LINE_COLOR: Record<LineName, string> = {
  Red: "#DA291C",
  Orange: "#ED8B00",
  Blue: "#003DA5",
  Green: "#00843D",
};
export const LINE_TEXT: Record<LineName, string> = {
  Red: "#FF6B5E",
  Orange: "#FFA733",
  Blue: "#6E9BFF",
  Green: "#3FBF74",
};
export const MULTI = "#9AA3AE";

type LineYear = {
  line: LineName;
  line_order: number;
  year: Year;
  matched_trip_min: number;
  mean_wait_min: number;
  gap_pct: number;
  weekend_pct_longer: number;
  buffer_pct: number;
  expected_wait_min: number;
  extra_wait_min: number;
  extra_wait_share_pct: number;
  daily_entries: number;
};
type Score = {
  line: LineName;
  metric: string;
  metric_order: number;
  value_2023: number;
  value_2025: number;
  change: number;
  change_text: string;
  verdict: string;
};
type Hourly = { line: LineName; year: Year; service_hour: number; mean_wait_min: number; departures: number };
type Zone = { branch: string; zone: string; zone_order: number; segments: number; pct_change: number };
export type Station = {
  year: Year;
  station: string;
  station_name: string;
  lines_served: string;
  gap_pct: number;
  extra_wait_min: number;
  daily_entries: number;
  rider_hours_lost: number;
  loss_rank: number;
  ridership_rank: number;
};
type StationRoute = { line: LineName; year: Year; extra_wait_min: number; departures: number; station: string; station_name: string; route_id: string };

const d = raw as unknown as {
  ly: LineYear[];
  sc: Score[];
  hr: Hourly[];
  gz: Zone[];
  st: Station[];
  sr: StationRoute[];
  hl: { page: number; tile: number; value_text: string; label: string }[];
};

export const lineYear = (line: LineName, year: Year) => d.ly.find((r) => r.line === line && r.year === year)!;

export const scorecard = d.sc;
export const score = (line: LineName, metric: string) => d.sc.find((r) => r.line === line && r.metric === metric)!;

export const hourly = (line: LineName, year: Year) =>
  d.hr.filter((r) => r.line === line && r.year === year).sort((a, b) => a.service_hour - b.service_hour);
export const HOURS = Array.from({ length: 20 }, (_, i) => i + 5); // 5 … 24 (24 = midnight hour)

export const zones = d.gz;
export const BRANCHES = ["Green-B", "Green-C", "Green-D", "Green-E"];
export const ZONES = ["Central subway", "Branch only", "Crosses both"];

export const stations = (year: Year) => d.st.filter((s) => s.year === year).sort((a, b) => a.loss_rank - b.loss_rank);
export const stationById = (id: string, year: Year) => d.st.find((s) => s.station === id && s.year === year);
export const stationRoutes = (id: string, year: Year) => d.sr.filter((r) => r.station === id && r.year === year);

export const linesOf = (s: Station): LineName[] => s.lines_served.split(",").map((x) => x.trim()) as LineName[];
export const stationColor = (s: Station) => {
  const ls = linesOf(s);
  return ls.length > 1 ? MULTI : LINE_COLOR[ls[0]];
};

/* System-wide headline figures, computed from the same tables the dashboard reads. */
const tile = (page: number, t: number) => d.hl.find((h) => h.page === page && h.tile === t)!;
const num = (s: string) => parseFloat(s.replace(/[^0-9.\-]/g, ""));
const riders = (y: Year) => LINES.reduce((a, l) => a + lineYear(l, y).daily_entries, 0);

export const headline = {
  wait25: num(tile(1, 1).value_text), // 8.7
  wait23: num(tile(1, 1).label.match(/\(([\d.]+) min/)![1]), // 9.9
  gap25: num(tile(1, 2).value_text), // 16.3
  gap23: num(tile(1, 2).label.match(/\(([\d.]+)%/)![1]), // 16.8
  riders25: riders(2025),
  riders23: riders(2023),
  ridersChange: num(tile(1, 3).value_text), // 8.9
  greenTrip: num(tile(2, 1).value_text), // 6.5
  greenUneven: num(tile(2, 2).value_text), // 22
  worstStationLoss: num(tile(2, 3).value_text), // 242
};

export const lossTotal = (y: Year) => stations(y).reduce((a, s) => a + s.rider_hours_lost, 0);

/* Pipeline record counts from the cleaning notebook (Section 2) and the ERD. */
export const PIPELINE = {
  raw: 138.7e6,
  clean: 128.2e6,
  retained: 92.4,
  travel: 115_242_735,
  headways: 11_878_735,
  gated: 1_058_097,
};

export const fmt = {
  int: (n: number) => Math.round(n).toLocaleString("en-US"),
  k: (n: number) => `${(n / 1000).toFixed(1)}K`,
  pct: (n: number, dp = 1) => `${n > 0 ? "+" : ""}${n.toFixed(dp)}%`,
};
