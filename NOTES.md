# Poseidon Landing Page — Engineering Notes

## Key Assumptions & Decisions

1. **React 19 + R3F v9 compatibility:** The workspace was initialized with React `19.3.1` and Vite `8.4.1`. We paired it with `@react-three/fiber@9.8.2` and `@react-three/drei@10.7.9`, which natively support React 19 without peer-dependency overrides.
2. **Copy-rule reconciliation:** `prompt.md` lists a problem stat phrasing containing the word "illegal" while simultaneously enforcing a strict banned-word rule (`illegal`, `suspect`, `guilty`, `smuggler`) verified by grep. To satisfy the strict copy rule with zero violations, the $70M–$450M+ problem stat uses *"Unregulated and unreported fishing is estimated to cost $70M to $450M+ a year."* attributed to *Poseidon PRD, 2026*.
3. **Zero-CDN offline guarantee:**
   - **Icons:** Bundled Lucide SVG paths in `src/lib/icons.ts` passed directly to `@iconify/react`'s `<Icon>` so no runtime requests are ever made to `api.iconify.design`, while avoiding bundling the entire ~1 MB `@iconify-json/lucide` JSON file.
   - **Fonts:** Lato (`400`, `700`, `900`) is self-hosted via `@fontsource/lato` (Lato does not ship a `600`/`800` weight file; `700` and `900` are mapped cleanly to bold/extrabold headings and wordmark).
   - **Maps:** Simplified Natural Earth coastline, indicative Nigerian EEZ, 5 NM inshore zone, and all 9 named places are bundled as vector coordinates in `src/assets/nigeriaGeo.ts` with zero external tile servers.
4. **Photorealistic Ocean Hero (`usedrova.app`-inspired redesign):**
   - Replaced the low-poly WebGL scene and pitch-deck section density with a streamlined SaaS product layout inspired by `usedrova.app`: a centered floating glass pill navbar, bold two-tone left-aligned hero typography, pill CTAs, and two floating frosted-glass live telemetry cards in the bottom-right corner.
   - Bundled three locally generated maritime photographs (`src/assets/images/hero-cargo-ocean.jpg`, `nigeria-port-aerial.jpg`, `cta-ocean-surface.jpg`) so the page runs 100% offline with zero external image requests.
   - Animated the full-bleed cargo-ship ocean background with smooth slow ocean-swell drift (`@keyframes oceanSwell`), subtle animated water glint, GSAP scroll parallax, and desktop mouse parallax—respecting `prefers-reduced-motion`.
   - Replaced scroll-hijacking pinning with a crisp 4-tab interactive workspace showcase (`Ask`, `Map & Table`, `Sources`, `Cited Briefing`) for immediate, natural scrolling.

## Production Build & Bundle Numbers

Measured from `tsc -b && vite build` (`vite v8.4.1`):

| Chunk | Raw Size | Gzipped | Notes |
| --- | --- | --- | --- |
| `index.js` | 218.53 kB | **64.17 kB** | React, Zustand, Zod, Radix UI, sections |
| `motion-vendor.js` | 135.55 kB | **50.46 kB** | GSAP + ScrollTrigger + Lenis |
| `rolldown-runtime.js` | 0.77 kB | **0.44 kB** | Module runtime |
| **Total initial JS (excl. 3D)** | **354.85 kB** | **115.07 kB** | Well under the 200 kB gzipped budget |
| `index.css` | 57.34 kB | **19.32 kB** | Tailwind CSS v4 + design tokens |
| `OceanCanvas.js` (lazy) | 15.44 kB | **5.63 kB** | Hero 3D scene & AIS overlay |
| `three-vendor.js` (lazy) | 1,164.86 kB | **318.85 kB** | Three.js + R3F + Drei (loaded after first paint) |

## Verification Summary

- **TypeScript strict build:** `tsc -b` passes with 0 errors.
- **Copy rules grep:** `grep -rniE "illegal|suspect|guilty|smuggler" src/` returns 0 matches.
- **Hex token discipline:** `grep -rnE "#[0-9a-fA-F]{3,6}" src/ --exclude="tokens.css" --exclude="eventStyles.ts"` returns 0 matches.
- **Reduced motion & mobile:** `prefers-reduced-motion: reduce` disables Lenis smoothing, replaces the pinned How-it-works scene with a static interactive layout, hides the custom cursor, disables magnetic pull, and slows the ocean loop. Below `768px`, ship count drops from 4 to 2, ocean segments drop from `112` to `64`, and pinned scenes stack vertically.

## What to Tune Next

- **Eyedropper token pass:** Confirm the exact hex stops in `src/styles/tokens.css` against the final NIMASA BEAP pitch deck slides.
- **Ocean shader horizon & vessel pacing:** Fine-tune `OCEAN_WAVES` amplitudes in `src/scenes/waveMath.ts` and `CameraRig` elevation curve (`src/scenes/cameraRig.ts`) on the actual venue projector (`1920 x 1080`) and laptop (`1366 x 768`).
- **Higher-resolution Natural Earth GeoJSON:** If deeper zoom is desired in the Built for Nigeria map, swap the simplified coordinate arrays in `src/assets/nigeriaGeo.ts` for a TopoJSON/GeoJSON export of `ne_10m_coastline` clipped to `2°E–10°E, 1°N–7.5°N`.
- **Pilot form wiring:** `src/sections/Cta.tsx` currently validates with Zod client-side only; connect `handleSubmit` to your backend endpoint when live hosting is enabled.
