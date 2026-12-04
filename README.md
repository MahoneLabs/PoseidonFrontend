# POSEIDON — Maritime Intelligence Frontend

Frontend application and landing page for **Poseidon**, a maritime intelligence platform built for the **NIMASA BEAP National Innovation Hackathon (Track 09: Ocean Data & Analytics)**.

Poseidon enables maritime analysts in Nigeria to ask plain-English questions about vessel activity across the Nigerian Exclusive Economic Zone (EEZ) and receive a linked map, a results table, traceable sources, and a cited briefing.

## Tech Stack

- **Framework:** React 19 + TypeScript (strict) + Vite 8
- **Styling:** Tailwind CSS v4 with CSS custom properties in `src/styles/tokens.css`
- **UI & Icons:** Radix UI primitives, bundled Iconify icons (zero runtime CDN calls), self-hosted Lato (`@fontsource/lato`)
- **State & Validation:** Zustand (UI state only), Zod
- **Motion:** Lenis smooth scroll synced with GSAP + ScrollTrigger

## Getting Started

### Prerequisites

- Node.js 22+
- pnpm 10+

### Install & Run

```bash
pnpm install
pnpm dev
```

### Production Build & Preview

```bash
pnpm build
pnpm preview
```

All fonts, icons, vector coastline data, and images are bundled locally so the production build runs completely offline with no third-party runtime requests.

## Project Structure

```text
src/
  app/         App root and scroll/hook wiring
  assets/      Poseidon SVG logo, bundled Nigeria GeoJSON coordinates, local imagery
  components/  Reusable UI primitives (Button, ForReviewChip, CitationChip, MockWorkspace, DemoModal)
  hooks/       Lenis + GSAP sync, scroll progress, reduced motion, mobile detection
  lib/         Event symbology map, UTC/coordinate formatters, bundled icon data
  sections/    Nav, Hero, Problem, HowItWorks, Detection, Trust, BuiltForNigeria, Cta, Footer
  state/       Zustand UI store
  styles/      Design tokens (tokens.css) and Tailwind entrypoint (tailwind.css)
```

## Data Attribution & Governance

- **Data:** Global Fishing Watch (CC BY-NC 4.0)
- **EEZ Boundary:** Marine Regions (CC BY 4.0) — indicative, not a legal boundary
- **Coastline:** Natural Earth
- **Inshore Corridor Rule:** Sea Fisheries Regulations 1992 (5 NM coastal zone)
- **Time Standard:** All times UTC

## Team

- Akintunde Tawose David
- Adebayo Peter Oluwagbemileke
- David Akintunde
- Praise Odeyemi
