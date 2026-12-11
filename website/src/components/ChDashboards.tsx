"use client";
import { useRef } from "react";
import { gsap, useGSAP, MQ } from "@/lib/motion";
import { useState } from "react";
import { TableauDash } from "./TableauDash";
import { LINKS } from "./ui";

/** Our Tableau workbook, both pages in one place: "Where to act →" and "← Overview" switch pages in place, as in Tableau. */
export function DashStop() {
  const [page, setPage] = useState<1 | 2>(1);
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(`${MQ.motion} and (min-width: 900px)`, () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "+=110%", pin: true, scrub: 0.6, anticipatePin: 1 } });
      tl.fromTo(".dash-intro", { xPercent: 0 }, { xPercent: -100, ease: "power1.inOut" }, 0)
        .fromTo(".dash-intro .di-big", { xPercent: 0 }, { xPercent: 35, ease: "power1.inOut" }, 0)
        .fromTo(".tb-fit, .dash-lead", { xPercent: 100 }, { xPercent: 0, ease: "power1.inOut" }, 0);
    });
    return () => mm.revert();
  }, { scope: root });
  return (
    <section ref={root} id="dashboards" className="dash-stop" aria-label="Our Tableau dashboard">
      <div className="dash-intro" aria-hidden="true"><p className="jn-k">Part 4</p><p className="di-big">Our Tableau dashboard</p><p className="jn-hint">Keep scrolling →</p></div>
      <div className="dash-lead">
        <span className="dash-part">Part 4 · Tools</span>
        <b>Our Tableau dashboard · {page === 1 ? "page 1, how reliability changed" : "page 2, where to act next"}</b>
        <span className="dash-hint">{page === 1 ? "Click any bar, line or tile to filter every chart · Esc resets" : "Click a station to trace it across every chart"}</span>
        <a href={LINKS.tableau} target="_blank" rel="noreferrer" className="dash-open">Open in Tableau Public ↗</a>
      </div>
      <TableauDash page={page} onNav={setPage} />
    </section>
  );
}
