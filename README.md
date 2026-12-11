<div align="center">

# 🚇 Assessing MBTA Subway Reliability

**BA777 · Team A09** · January–June 2023 vs 2025 · Red, Orange, Blue and Green lines

*Boston's trains got faster on three lines. Did the subway get more dependable for riders?*

[![Live website](https://img.shields.io/badge/▶_Live_website-Vercel-000000?style=for-the-badge)](https://mbta-subway-reliability-a09.vercel.app)
[![GitHub Pages copy](https://img.shields.io/badge/▶_Mirror-GitHub_Pages-2A78D6?style=for-the-badge)](https://sanjanatanna.github.io/A09-MBTA-Subway-Reliability/)
[![Tableau dashboard](https://img.shields.io/badge/▦_Dashboard-Tableau_Public-E97627?style=for-the-badge)](https://public.tableau.com/app/profile/fan.yu.chiu8158/viz/A09-MBTA-Dashboard/1_Howreliabilitychanged)
[![Colab notebook](https://img.shields.io/badge/📓_Notebook-Google_Colab-F9AB00?style=for-the-badge)](https://colab.research.google.com/drive/1XIfLT5cCJ37RIz1EuX9dyR7LI9mFhAfh?usp=sharing)

<a href="https://mbta-subway-reliability-a09.vercel.app"><img src="assets/website-tour.gif" alt="Scrolling through the A09 website" width="800"></a>

<sub>Click the animation to open the live site. Use <kbd>→</kbd> / <kbd>←</kbd> to jump between stops and <kbd>M</kbd> for the route map.</sub>

</div>

---

## The story in one line

> **Speed came back on Red, Orange and Blue. Steadiness did not, and the Green Line got slower at every hour of the day.**

| | Red | Orange | Blue | Green |
|---|:-:|:-:|:-:|:-:|
| Minutes between trains, 2023 → 2025 | 13.2 → **8.0** | 11.8 → **7.3** | 8.5 → **6.7** | 8.9 → **9.6** |
| Change | 🟢 −39.2% | 🟢 −38.1% | 🟢 −20.4% | 🔴 +7.3% |
| Trip time on the same station pairs | 🟢 −34.3% | 🟢 −18.7% | 🟢 −11.0% | 🔴 +6.5% |
| Daily gated entries (thousands) | 74.5 → 83.7 | 62.7 → 75.5 | 31.5 → 28.9 | 47.6 → 47.4 |

**Four findings**

1. **Most lines improved, Green did not.** Red and Orange trains come almost 40% more often than in 2023. Green is the only line that went backwards.
2. **Green's problem isn't just rush hour.** It is behind 2023 at every hour, with the widest gaps early in the morning and late at night.
3. **Lost time is concentrated downtown.** The top 10 stations hold 44.8% of rider-hours lost to uneven spacing; North Station alone loses about 242 rider-hours a day.
4. **Frequency is step one, evenness is next.** Uneven spacing is a growing share of the wait on every line.

---

## 🗺️ Take the ride

The website is laid out like a trip on the T: one stop per chapter. Click a stop to see it.

<details open>
<summary><b>Platform · You left early. You still arrived late.</b></summary>
<br><img src="assets/screenshots/01-hero.png" width="800">
</details>

<details>
<summary><b>Route · Five stations, one question</b></summary>
<br><img src="assets/screenshots/02-route.png" width="800">
</details>

<details>
<summary><b>03 · Why it matters: more riders are back</b></summary>
<br><img src="assets/screenshots/03-why-it-matters.png" width="800">
</details>

<details>
<summary><b>04 · Method: from 138.7 million records to four measures</b></summary>
<br><img src="assets/screenshots/04-method.png" width="800">
</details>

<details>
<summary><b>05 · Data model: one station key ties service to ridership</b></summary>
<br><img src="assets/screenshots/05-data-model.png" width="800">
</details>

<details>
<summary><b>06 · 2023 vs 2025: speed came back on three lines</b></summary>
<br><img src="assets/screenshots/06-2023-vs-2025.png" width="800">
</details>

<details>
<summary><b>07 · Four lines: Green was slower at every hour</b></summary>
<br><img src="assets/screenshots/07-four-lines.png" width="800">
</details>

<details>
<summary><b>08 · Lost time: it moved downtown, to the Green Line</b></summary>
<br><img src="assets/screenshots/08-lost-time.png" width="800">
</details>

<details>
<summary><b>09 · Who pays: busy downtown stops carry the cost</b></summary>
<br><img src="assets/screenshots/09-who-pays.png" width="800">
</details>

<details>
<summary><b>10 · Your trip: pick a station and a time</b></summary>
<br><img src="assets/screenshots/10-your-trip.png" width="800">
</details>

<details>
<summary><b>11 · Dashboard: page 1, how reliability changed</b></summary>
<br><img src="assets/screenshots/11-dashboard-page1.png" width="800">
</details>

<details>
<summary><b>11 · Dashboard: page 2, where to act next</b></summary>
<br><img src="assets/screenshots/12-dashboard-page2.png" width="800">
</details>

<details>
<summary><b>12 · What to do: faster is done, dependable is next</b></summary>
<br><img src="assets/screenshots/13-what-to-do.png" width="800">
</details>

---

## 📊 Tableau dashboard

Two pages, built for an MBTA planner. **[Open it on Tableau Public ↗](https://public.tableau.com/app/profile/fan.yu.chiu8158/viz/A09-MBTA-Dashboard/1_Howreliabilitychanged)**

| Page 1 · How reliability changed | Page 2 · Where to act next |
|---|---|
| <img src="dashboard/A09-Dashboard-Page1.png" width="400"> | <img src="dashboard/A09-Dashboard-Page2.png" width="400"> |
| Did every line improve? Is Green's problem just rush hour? How bad is the worst hour? Is the ride itself faster? | Which stations lose the most rider time, which are both busy and badly spaced, and which Green branches slowed down. |

---

## 🔧 How we built it

```mermaid
flowchart LR
    A["MBTA open data<br/>138.7M raw records"] --> B["Clean in Colab<br/>128.2M rows kept (92.4%)"]
    B --> C[("BigQuery<br/>fact + lookup tables")]
    C --> D["Four measures<br/>wait · trip time · gaps · buffer"]
    D --> E["Tableau dashboard"]
    D --> F["Website<br/>Next.js on Vercel"]
    D --> G["Presentation"]
```

| Source | Raw rows | Clean rows |
|---|--:|--:|
| Travel times (2023 + 2025) | 53.0M + 64.9M | 115.2M |
| Headways (2023 + 2025) | 11.7M + 6.8M | 11.9M |
| Gated station entries (2023 + 2025) | 1.13M + 1.11M | 1.06M |

<details>
<summary><b>How each measure is defined</b></summary>

- **Minutes between trains:** average headway at a platform. The dashboard calls this "average wait"; it is how often trains come, not one rider's wait.
- **Expected wait:** Σh² ÷ 2Σh, the average wait for a rider who arrives at a random moment.
- **Extra wait:** how much longer that is than if the same trains were evenly spaced. Its share of expected wait is the *bunching share*.
- **Service gap:** a headway more than 1.5× the same year's median for that route, hour and day type, so it measures relative irregularity.
- **Buffer:** Σ(p95 − median) ÷ Σ median trip time, the extra time a rider must allow to arrive on time.
- **Trip time:** summed medians over station pairs with 100+ trips in both years.
- **Rider-hours lost:** daily riders × extra wait ÷ 60.

</details>

<details>
<summary><b>Data model (ERD)</b></summary>
<br>
<img src="erd/A09-ERD.png" width="800">

The full diagram is in [`erd/A09-ERD-full.png`](erd/A09-ERD-full.png), and [`erd/A09-ERD.dbml`](erd/A09-ERD.dbml) can be pasted into [dbdiagram.io](https://dbdiagram.io) to explore it.
</details>

<details>
<summary><b>Limitations</b></summary>

- **Two snapshots, not cause and effect.** We show where to look; we can't separate the track program from everything else that changed between 2023 and 2025.
- **Like-for-like platforms only.** Headways were recorded differently in the two years, so we kept only platforms measured the same way (67 stations in 2023, 58 in 2025).
- **Six months, estimated waits.** January–June only. Waits are estimated from gaps between trains, not observed riders, and gated entries miss Green Line surface stops.
- The "Your trip" hours are a model estimate, not a measured figure.

</details>

---

## 📁 What's in this repo

```
├── docs/             Static copy of the website, served by GitHub Pages
├── website/          Next.js source for the website (the version on Vercel)
├── notebooks/        Final Colab notebook + the six member notebooks, one per data source
├── presentation/     Final slide deck and the speaker script
├── dashboard/        Screenshots of both Tableau dashboard pages
├── erd/              Entity-relationship diagram (PNG + DBML)
└── assets/           README screenshots and the tour GIF
```

**Run the website locally**

```bash
cd website
npm install
npm run dev
```

Then open http://localhost:3000.

---

<div align="center">
<sub>BA777 · Team A09 · Data: <a href="https://mbta-massdot.opendata.arcgis.com">MBTA Open Data Portal</a></sub>
</div>
