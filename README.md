# 31-Day Personal Growth Tracker

Web application implementing every section of the 31-Day Personal Growth Tracker PDF (`revised_31_day_tracker_white_headers_369_fixed.pdf`).

Data is stored locally in the browser using `localStorage`, with built-in **Export** and **Import** JSON backup controls in the top bar.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Deploying to Vercel

This repository is configured as a static Vite SPA via [vercel.json](vercel.json):

```bash
npx vercel --prod
```

Or connect the Git repository in Vercel — it runs `npm run build` and deploys `dist/` with zero database or server environment variables required.

## Tests

```bash
npm test
```
