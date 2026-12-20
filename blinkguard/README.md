# BlinkGuard

Browser app that counts your blinks with your webcam, entirely on-device (MediaPipe Face Landmarker), and nudges you to blink, take breaks, and sit back.

## Run locally

If you haven't extracted the archive yet:

```bash
unzip blinkguard.zip
```

Then install dependencies and start the Vite dev server from inside `blinkguard/`:

```bash
cd blinkguard
npm install
npm run dev      # http://localhost:5173 (camera works on localhost)
```

### Other scripts

```bash
npm run build    # type-check (tsc --noEmit) + production build into dist/
npm run preview  # serve the production dist/ build locally
```

## Deploy (camera needs HTTPS)

Webcam access requires a secure context (`localhost` or `https://`). Both `netlify.toml` and `vercel.json` are already included with `Permissions-Policy: camera=(self)`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: no-referrer`.

- **Netlify / Vercel:** import the `blinkguard/` directory; build command `npm run build`, output directory `dist`.
- **Any static host:** upload `dist/` and serve it over HTTPS with the same camera permissions header.

## Project structure

- `src/services/vision.ts` — webcam stream, MediaPipe Face Landmarker loading, blink detection, and face distance estimate.
- `src/types.ts` — `MonitorSnapshot` and shared types decoupling vision from the UI (so a native module can replace `vision.ts` later).
- `src/settings.ts` — reminder settings persisted in `localStorage` under `blinkguard:settings` (onboarding state uses `blinkguard:onboarded`).
- `src/App.tsx` — onboarding flow, reminder scheduling, toast & background desktop notifications, and page routing.
- `src/pages/` — `Dashboard`, `Analytics`, `History`, `Settings`, and `Onboarding`.
- `netlify.toml`, `vercel.json` — hosting config and camera/security headers.

## Notes

- On first use, the MediaPipe face model (~4 MB) and WASM runtime load from jsDelivr / Google Storage. Video frames never leave your device and are never stored.
- Blink rate uses a rolling 60 s window (first reading appears after 15 s). Face distance is a rough, uncalibrated estimate.
- Reminders trigger while monitoring is active and a face is detected (low blink rate < 10/min, distance < 40 cm, break interval, and long session > 90 min).
- Browsers throttle camera processing in background tabs, so keep the tab visible. Desktop notifications only fire when the tab is hidden and permission is granted.
- Analytics and History currently show sample data; settings and onboarding state persist in `localStorage`.

## Troubleshooting

- **`EPERM: operation not permitted, stat '.../package.json'`:** Browserslist walks up parent directories looking for config when none is defined. `blinkguard/package.json` includes `"browserslist": ["defaults"]` to keep lookup inside the project directory.
- **Camera blocked or unavailable:** Click the lock/camera icon in your browser's address bar, allow Camera access, and re-enable monitoring. Make sure you are on `http://localhost` or `https://`.
- **Model failed to load:** Check your internet connection so the browser can download the WASM runtime and face model on first run (they use GPU when available and fall back to CPU).
