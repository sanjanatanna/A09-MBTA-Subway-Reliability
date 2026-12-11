# Website source

Next.js source for the A09 data story, live at https://mbta-subway-reliability-a09.vercel.app.

```bash
npm install
npm run dev          # http://localhost:3000
STATIC_EXPORT=1 npx next build   # static copy in .next-export/
```

All chart data lives in `src/data/mbta.json`; chapters are in `src/components/`.
