# POSEIDON — Frontend Technical Blueprint

**Version 1.0 | Working Architecture Document | Hackathon edition (5-day build)**

Prepared for the Poseidon frontend workstream, 2 December 2026

## Purpose

A working technical document that organizes the frontend direction for the hackathon, records current decisions and identifies areas that still require validation. It is not a final technical specification.

---

## 1. Project Overview

Poseidon is a maritime intelligence platform that helps analysts ask questions about vessel activity in plain English and receive a map, a table, traceable sources and a cited briefing. The frontend does not interpret questions, write queries or apply detection rules. It displays what the backend returns, clearly and traceably.

The frontend will support four primary workflows:

- **Ask:** A chat panel where analysts type questions or tap sample questions.
- **See:** An interactive map linked to a results table.
- **Detect:** Visual styles, filters and explanations for each detection type.
- **Report:** A briefing view with sentence-level citations and PDF export.

**Design principle:** trust is the product. Every answer must be traceable in one click, every flag must be labelled as for review, and no claim may appear without a data row behind it.

---

## 2. Project Requirements

The following requirements come from the PRD and form the foundation of the hackathon prototype.

- Chat interface that sends questions and shows answers with the tool used (FR-1).
- Map showing tracks, flagged events, the EEZ, the 5 NM inshore zone and known places (FR-2, FR-4).
- Results table linked to the map: selecting a row highlights the map, and the reverse (FR-4).
- Sources panel on every answer: tool, arguments, dataset, licence and thresholds (FR-5).
- Visual rendering of AIS gap, loitering, encounter and inshore-zone detections (FR-8 to FR-11).
- One-click briefing with every sentence cited, plus PDF export (FR-17).
- Offline demonstration using prepared data.
- Stretch only: clarification questions (FR-3), vessel drawer (FR-6), port visits and dark vessels (FR-13, FR-15).

Out of scope for the hackathon: user accounts, agency data, ocean layers, risk ranking, analyst feedback on flags and the mobile app.

---

## 3. Proposed Technology Direction

The PRD names React, TypeScript and MapLibre. The remaining choices are our current direction, selected for speed of delivery and for working with no internet.

| Area | Proposed technology |
| --- | --- |
| Build tool | Vite |
| Framework | React 18 with TypeScript (strict) |
| Styling | Tailwind CSS with design tokens as CSS variables |
| Accessible components | Radix UI |
| Map | MapLibre GL JS with react-map-gl/maplibre |
| Server state | TanStack Query |
| UI state | Zustand |
| Table | TanStack Table with TanStack Virtual |
| Validation | Zod |
| Routing | React Router (two routes) |
| Icons | Iconify |
| Fonts | Lato, self-hosted with @fontsource |
| Dates | date-fns |
| Mocking | Fixture files with a replay adapter |
| Testing | Vitest, plus one Playwright smoke test |

Avoid Redux, chart libraries, map tile CDNs and anything that loads from a third-party host at runtime.

---

## 4. Design System

The pitch deck sets the visual language: deep navy for authority, bright blue for action and large light-blue surfaces for calm. The app uses a light theme by default so it matches the deck and projects well in a bright venue.

### 4.1 Logo

A rounded square in the blue gradient with a white trident over a wave line. It reads at 16 px and works on light and navy backgrounds. Use it in the top bar and as the favicon; PNG files are provided in 1024, 512 and 64 px.

| Element | Specification |
| --- | --- |
| Top-bar lockup | Mark at 32 px, then POSEIDON in Lato 800, 18 px, letter-spacing 0.12em, white on navy-900 |
| Tagline | MARITIME INTELLIGENCE, 10 px uppercase, 0.16em tracking |
| Light backgrounds | Wordmark in navy-700 |
| Clear space | One quarter of the mark width |
| Minimum size | 16 px; never stretch, recolour or add shadows |

### 4.2 Colour Tokens

Hex values are read from the pitch deck by eye. Confirm them with an eyedropper, define them once as CSS variables and never hard-code hex values in components.

| Token | Hex | Use |
| --- | --- | --- |
| `navy-900` | `#06285C` | Top bar, welcome panel, briefing header |
| `navy-700` | `#0B3D91` | Headings, wordmark, links, active tabs |
| `blue-600` | `#1470D6` | Primary buttons (white text passes AA) |
| `blue-500` | `#1E90FF` | Accent: focus ring, tracks, selection, icons |
| `blue-300` | `#8CC4FF` | Hover tints, selected-row border |
| `blue-200` | `#C9DCF3` | Borders and dividers |
| `blue-100` | `#E8F1FC` | Panels, chat bubbles, table header, chips |
| `blue-50` | `#F3F8FE` | App background |
| `white` | `#FFFFFF` | Cards, map controls, briefing page |
| `ink-900` | `#14233B` | Body text |
| `ink-600` | `#4A5B78` | Secondary text |
| `ink-500` | `#6B7A94` | Labels and captions (12 px bold or larger) |
| `success` | `#1F9D6B` | Online, data loaded |
| `warning` | `#B7791F` on `#FEF3C7` | Offline replay, partial data |
| `danger` | `#D93B4A` | Errors only; never used to label a vessel |

White text on `blue-500` is only about 3.3:1 contrast. Use `blue-500` for graphics and accents, and `blue-600` for any filled control with text.

### 4.3 Map and Event Symbology

Every event type has a colour and a distinct shape, so nothing relies on colour alone.

| Event type | Colour | Marker | Map geometry |
| --- | --- | --- | --- |
| AIS gap | `#F59E0B` | Hollow circle | Dashed line from last position to reappearance |
| Loitering | `#8B5CF6` | Diamond | Point |
| Encounter | `#0EA5A4` | Two linked dots | Point, line to second vessel |
| Inshore-zone fishing | `#E5484D` | Triangle | Point |
| Port visit | `#2563EB` | Square | Point |
| Dark vessel | `#475569` | Cross | Point |
| Vessel track | `#1E90FF` | n/a | 2 px line, 70% opacity |

Base map: ocean `#EAF3FD`, land `#F4F6F8`, coastline `#B8C9DE`. EEZ boundary: 2 px dashed `navy-700`. 5 NM inshore zone: `#E5484D` at 12% fill with a dashed outline. Selected events get a `blue-500` halo and a white ring.

### 4.4 Typography and Shape

- Lato throughout, as in the deck: headings 700, body 400, buttons 600.
- Sizes: page title 24 px, panel heading 16 px, body 14 px, table 13 px with tabular numerals, captions 12 px. Nothing smaller than 12 px.
- Section labels copy the deck: uppercase, 11 to 12 px, 0.14em tracking, `blue-500`.
- MMSI, coordinates and tool arguments use a monospace stack.
- 4 px spacing grid; cards radius 12 px; chips fully rounded; 1 px `blue-200` borders; one soft shadow for floating elements.
- Motion limited to 150 to 200 ms fades and slides, and respects reduced-motion settings.
- Presentation mode (`Shift + P`) scales text to 112% for the projector.

### 4.5 Copy Rules

- Never use *illegal*, *suspect*, *guilty* or *smuggler*. Use *flagged for review*, *pattern detected* or *possible*.
- Every flag shows a neutral **For review** chip (`blue-100` fill, `navy-700` text), never red.
- Every flag states its rule in plain words, for example: *AIS off for 14 h, began 63 NM offshore (rule: 12 h or more, 50 NM or more)*.
- Show the blind-spot note under results: vessels under about 15 m and canoes without AIS are not visible, and some vessels switch off AIS for safety.
- Caption the EEZ as indicative, not a legal boundary.
- Footer credit: Data from Global Fishing Watch (CC BY-NC 4.0); EEZ from Marine Regions (CC BY 4.0); coastline from Natural Earth.
- Show all times in UTC and say so.

---

## 5. Proposed Application Architecture

A single-page application with clear layers. We will not split into micro-frontends or add a monorepo. Desktop first, designed for a 1920 x 1080 projector and a 1366 x 768 laptop.

### 5.1 Workspace layout

Route `/`. Top bar (`navy-900`, 56 px) with logo, dataset pill, connection pill and the Generate briefing button. Left Ask panel (400 px). Centre map. Bottom dock (resizable, 38% height) with Results and Sources tabs. Right drawer (380 px) for event details.

### 5.2 Ask panel

Conversation thread, a tool chip on every answer (for example `ais_gaps, EEZ, last 90 days`), a composer and a welcome state. The welcome state shows five sample-question chips from the PRD:

- Which vessels switched off AIS inside our EEZ in the last 90 days?
- Which trawlers fished within 5 nautical miles of the coast in October?
- Which vessels met at sea off Escravos or Bonny last month?
- Which vessels anchored near Lagos this week?
- Which vessels were loitering far offshore in the last 30 days?

### 5.3 Map

- Offline-safe base map drawn from bundled Natural Earth GeoJSON; no remote tiles.
- Separate GeoJSON sources for events (clustered at low zoom), tracks and gap lines, zones and places.
- One icon per event type, matching the shapes in section 4.3.
- Selection through `feature-state`; `flyTo` with padding for the open drawer.
- Fit to the results after every answer; default view is the whole Nigerian EEZ.
- Layer control, legend and the EEZ caption.

### 5.4 Results table

Columns: type, vessel, flag, start (UTC), duration, distance from shore (NM), rule and a For review chip. Sortable, filterable by type and virtualised past about 200 rows. The selected row uses a `blue-100` fill and a `blue-500` left border. Map and table never talk to each other directly; both read and write `selectedEventId` in the store.

### 5.5 Sources panel

An accordion showing the tool that ran, its arguments (copyable), the dataset and period, the licence and credit, every threshold with its citation (Global Fishing Watch caveat or Sea Fisheries Regulations 1992), row count, run time and limitations.

### 5.6 Briefing view

Route `/briefing/:answerId`. A white A4-proportioned page with a `navy-900` header band, the logo, title and period. Sentences are grouped as confirmed facts and analytical observations, each ending in citation chips. Clicking a chip shows the underlying row and links back to it. Footer lists sources, licences and limitations. A print stylesheet provides a fallback PDF.

### 5.7 Required states

| State | Behaviour |
| --- | --- |
| Empty | Welcome panel with sample chips |
| Loading | Skeleton rows, dimmed map, step text, still-working hint after 8 s |
| No results | Message plus the arguments used, so nothing looks hidden |
| Needs clarification (stretch) | One question with quick-reply chips |
| Error | Plain message, Retry button, collapsible technical detail |
| Offline replay | Amber pill: Offline replay, prepared data |

---

## 6. Project Structure and State

```text
src/
  app/          routes, providers, AppShell
  api/          client, endpoints, Zod schemas, adapters (live, replay, mock)
  features/
    ask/        ChatPanel, Composer, SuggestionChips
    map/        MapView, layers, LayerControl, Legend, mapStyle
    results/    ResultsDock, ResultsTable, EventDetailCard
    sources/    SourcesPanel
    briefing/   BriefingView, CitationChip
    vessel/     VesselDrawer (stretch)
  state/        useWorkspaceStore
  ui/           Button, Chip, Tooltip, Skeleton, StatusPill
  lib/          format helpers, eventStyles
  fixtures/     recorded API responses, zone GeoJSON
  styles/       tokens.css, tailwind.css
```

**Data flow:** a user action calls a TanStack Query mutation, the API client validates the response with Zod, and components read the cache by answer id. Zustand holds only UI state: selected and hovered event, active answer, layer visibility, dock tab and drawer state. Server data is never copied into Zustand.

---

## 7. API and Backend Integration

The backend blueprint leaves the API undecided, and the documents disagree on the stack: the Backend Blueprint proposes Python with FastAPI, while the PRD names a Node and TypeScript API. The frontend will not wait on this. We work contract first: the frontend proposes the contract below, the backend confirms or edits it on Day 1, and both sides build to it.

| Endpoint | Purpose |
| --- | --- |
| `POST /api/ask` | Question in, answer out (events, vessels, tool info, sources, limitations) |
| `GET /api/zones` | EEZ, 5 NM zone and place polygons as GeoJSON |
| `GET /api/places` | Known places for chips and labels |
| `GET /api/answers/:id/events` | Next page of events (cursor) |
| `GET /api/vessels/:id` | Vessel details (stretch) |
| `POST /api/briefings` | Briefing as structured sentences with row citations |
| `GET /api/briefings/:id/pdf` | Server-rendered PDF (preferred) |
| `GET /api/health` | Drives the connection pill |

Core types the frontend expects:

```ts
type EventType = 'ais_gap' | 'loitering' | 'encounter' | 'inshore_fishing' |
  'port_visit' | 'dark_vessel';

interface FlaggedEvent {
  id: string; type: EventType; vesselIds: string[];
  start: string; end?: string;               // ISO 8601, UTC
  position: [number, number];                // lon, lat
  endPosition?: [number, number];            // gaps
  durationHours?: number; distanceFromShoreNm?: number;
  rule: { id: string; label: string; threshold: string; citation: string };
  sourceRef: string;
}

interface Briefing {
  id: string; title: string; generatedAt: string;
  sections: { heading: string; sentences: { text: string; kind: 'fact' |
    'observation'; rowIds: string[] }[] }[];
  sources: { id: string; label: string; licence: string; credit: string }[];
  limitations: string[];
}
```

**Rules for the client:** parse every response with Zod; abort stale requests; coordinates are `[lon, lat]`; timestamps are ISO 8601 UTC. A fact sentence with no `rowIds` is treated as a bug: it shows a warning in development and is dropped in production.

**Open decisions:** the API stack (types generated from OpenAPI if FastAPI, shared Zod schemas if Node); who generates the PDF (preferred: backend); whether answers stream (assumed: no); whether track geometry exists or only event positions.

---

## 8. Offline and Demo Resilience

Venue Wi-Fi and live APIs can fail on stage, so the frontend supports three API modes, switched by the `VITE_API_MODE` variable.

| Mode | Behaviour |
| --- | --- |
| `live` | Calls the real backend |
| `replay` | Serves recorded real responses for the sample questions and the 25-question test set, matched by normalised question text |
| `mock` | Synthetic data for building the UI before the backend is ready |

- A script saves live responses into fixtures during integration, so replay shows real data.
- Fonts and all assets are self-hosted; the production build is static files that run on a laptop with no network.
- The amber replay pill shows whenever replay mode is active, so the demo stays honest.
- Test the full demo script with Wi-Fi off on two devices and record the backup video from that build.

---

## 9. Performance and Accessibility

- Show skeletons immediately so the 10-second PRD target is never wasted on a blank screen.
- Memoise table rows and map data; lazy-load the briefing route.
- Design for a few thousand events without lag, and test early with 5,000 synthetic events.
- Measure with the browser profiler before optimising anything.
- Visible focus rings (`blue-500`, 2 px) and full keyboard use of chips, composer, table and drawer.
- `aria-live` announcements for new answers; the table is the accessible equivalent of the map.
- AA contrast for all text; shapes plus colour for event types.

---

## 10. Security and Data Governance

- No API keys in the frontend; configuration through environment variables.
- Render all assistant and API text as plain text; no raw HTML injection.
- Call only read-only analytical endpoints.
- No sensitive data in console logs in production.
- Data-source attribution and licence credit shown on every screen and in the briefing.
- Crew and owner details are not shown in the hackathon build.

---

## 11. Testing Strategy

- Unit tests (Vitest) for Zod schemas against fixtures, format helpers and the selection store.
- Citation renderer tests, including the uncited-fact guard.
- Component checks that table selection and map selection stay in sync.
- One Playwright smoke test in replay mode: ask a sample question, select a row, open Sources, generate a briefing.
- Manual run of all 25 test questions through the UI.
- Manual check at 1920 x 1080 and 1366 x 768, and a full offline run.

---

## 12. Proposed Implementation Roadmap

Five build days (Wednesday 2 December to Sunday 6 December), then a freeze day before the hackathon on 8 December.

### Day 1 (Wed 2 Dec) — Foundation and contract

Scaffold Vite, TypeScript and Tailwind; add tokens, fonts and logo; build the AppShell; agree the API contract; record first fixtures and enable mock mode.

### Day 2 (Thu 3 Dec) — Map

Offline base map, EEZ, 5 NM zone and places; event layers with shapes and clustering; gap lines; legend and layer control.

### Day 3 (Fri 4 Dec) — Ask, table and Sources

Chat panel with states; Zod-validated API client; results table; two-way selection with the map; event detail drawer; complete Sources panel.

### Day 4 (Sat 5 Dec) — Briefing and states

Briefing view with citation chips; PDF download and print fallback; empty, no-result, error and offline states. Feature freeze at end of day.

### Day 5 (Sun 6 Dec) — Real data and polish

Switch to the live API; record fixtures; run the 25 questions; performance and accessibility pass; Presentation mode. Vessel drawer only if everything else is done.

### Freeze (Mon 7 Dec) — Rehearse

Bug fixes only; offline run on two devices; backup video; five pitch rehearsals.

**Cut order if time runs short:** vessel drawer, clarification state, places layer, Presentation mode, print styling. **Never cut:** two-way map and table, Sources panel, cited briefing, offline replay.

**Demo path the build must support (about 90 seconds):** welcome panel, AIS-gap question, row click highlighting the map, Sources panel, the 5 NM trawling question, Generate briefing, citations, PDF download, offline run.

---

## 13. Technical Decision Principles

- The PRD defines product requirements, not every implementation detail.
- Trust before polish: traceability, labels and sources outrank animation.
- Build the demo path completely before adding anything else.
- The UI shows only what the backend returned; it never infers or fills in facts.
- Avoid unnecessary abstractions, libraries and premature optimization.
- Keep every design token in one place.
- Keep the app runnable with no internet.
- Document important decisions and their trade-offs.

---

## 14. Current Technical Direction

Our current direction is summarized below:

- React and TypeScript with Vite as the frontend foundation.
- Tailwind CSS with design tokens drawn from the NIMASA BEAP pitch deck.
- MapLibre with an offline-safe base map.
- TanStack Query for server state and Zustand for UI state.
- Contract-first integration with the backend, validated by Zod.
- Fixture-based replay mode for the offline demonstration.
- A shared selection model linking map and table.
- Cited, structured briefings rendered with PDF export.

These are working decisions. Any decision that has not been validated against the requirements and data should remain open to revision.

## Next step

Begin Day 1 by setting up the project foundation, then sit with the backend engineer to agree the API contract. Proceed incrementally, validating each decision on a working screen before building on it.
