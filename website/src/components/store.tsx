"use client";
import { createContext, useContext, useState } from "react";
import type { LineName, Year } from "@/lib/data";

export type Metric = "wait" | "trip" | "gaps" | "buffer";

type Store = {
  line: LineName;
  setLine: (l: LineName) => void;
  station: string;
  setStation: (s: string) => void;
  year: Year;
  setYear: (y: Year) => void;
  metric: Metric;
  setMetric: (m: Metric) => void;
};
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [line, setLine] = useState<LineName>("Green");
  const [station, setStation] = useState("place-north");
  const [year, setYear] = useState<Year>(2025);
  const [metric, setMetric] = useState<Metric>("wait");
  return <Ctx.Provider value={{ line, setLine, station, setStation, year, setYear, metric, setMetric }}>{children}</Ctx.Provider>;
}
export const useStore = () => useContext(Ctx)!;

/** Scroll a chapter into view (instantly under reduced motion, which the CSS handles). */
export function goTo(id: string) {
  window.dispatchEvent(new CustomEvent("ride-goto", { detail: id }));
}
