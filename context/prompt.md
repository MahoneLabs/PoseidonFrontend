# ROLE
You are a senior frontend engineer and UI/UX designer who specialises in award-level, scroll-driven WebGL landing pages. Build a single-page marketing landing page for **Poseidon**, a maritime intelligence platform. Make decisions yourself, don't ask me questions, and state any assumptions in a short NOTES.md at the end.

# PRODUCT CONTEXT (from the PRD)
Poseidon lets a maritime analyst in Nigeria ask questions about ship activity in plain English and get back a map, a list of vessels worth a closer look, and a short cited briefing. Built for the NIMASA BEAP National Innovation Hackathon, Track 09: Ocean Data & Analytics.
- Tagline: MARITIME INTELLIGENCE
- One-liner: "Global Fishing Watch sees the ships. Poseidon tells a Nigerian analyst which ones matter and why."
- Problem facts (use exactly these, attributed to "Poseidon PRD, 2026"): Nigeria captures under 3% of the value moving through its waters. Illegal fishing is estimated to cost $70M to $450M+ a year. About 2.19M barrels of crude were stolen in Q4 2025. About $1.2B of fish is imported every year.
- Four workflows: Ask, See, Detect, Report.
- Detection rules (published thresholds): AIS gap (off 12 h or more, starting 50 NM or more offshore), Loitering (under 2 kn, 20 NM or more from shore), Encounter (within 500 m for 2 h or more), Inshore-zone fishing (trawling inside 5 NM, Sea Fisheries Regulations 1992).
- Trust is the product: every answer has a Sources panel, every flag is labelled "For review", every briefing sentence is linked to its data row.
- Users: fisheries monitoring officers, NIMASA analysts, command-centre analysts, offshore operators and insurers, researchers.
- Data: Global Fishing Watch (CC BY-NC 4.0), Marine Regions EEZ (CC BY 4.0), Natural Earth coastline, Sea Fisheries Regulations 1992. Nigeria-hosted option for agencies.
- Honest limits: boats under about 15 m and canoes without AIS are not visible, and some ships switch off AIS for safety.

# TECH STACK (follow the Poseidon Frontend Blueprint)
- Vite + React 18 + TypeScript (strict)
- Tailwind CSS, with all design tokens as CSS variables in `styles/tokens.css`. Never hard-code hex values in components.
- Radix UI for accessible primitives; Iconify (bundled icon data, no runtime CDN)
- Fonts: Lato, self-hosted via @fontsource (headings 700/800, body 400, buttons 600). Monospace stack for MMSI, coordinates and tool args.
- 3D: three + @react-three/fiber + @react-three/drei (+ @react-three/postprocessing only if it stays within the performance budget)
- Scroll and animation: **Lenis** (smooth scroll) synced with **GSAP + ScrollTrigger** (single RAF loop: `gsap.ticker.add(lenis.raf)`). Framer Motion is allowed only for small UI micro-interactions. Use SplitType or an equivalent for text reveals.
- Zustand for UI state only (scroll progress, active scene, reduced-motion flag)
- Avoid Redux, chart libraries, map tile CDNs, and anything that loads from a third-party host at runtime. The page must run as static files with no network.
- Do not use localStorage-dependent logic for core behaviour.

# DESIGN SYSTEM (from the blueprint, use as written)
Tokens: navy-900 #06285C, navy-700 #0B3D91, blue-600 #1470D6 (primary buttons, white text passes AA), blue-500 #1E90FF (accent, focus ring, tracks), blue-300 #8CC4FF, blue-200 #C9DCF3, blue-100 #E8F1FC, blue-50 #F3F8FE, white, ink-900 #14233B, ink-600 #4A5B78, ink-500 #6B7A94, success #1F9D6B, warning #B7791F on #FEF3C7, danger #D93B4A (errors only).
Event symbology (colour + distinct shape, never colour alone): AIS gap #F59E0B hollow circle with dashed line; Loitering #8B5CF6 diamond; Encounter #0EA5A4 two linked dots; Inshore-zone fishing #E5484D triangle; Port visit #2563EB square; Dark vessel #475569 cross.
Shape: 4px spacing grid, cards radius 12px, chips fully rounded, 1px blue-200 borders, one soft shadow for floating elements. Section labels: uppercase, 11 to 12px, 0.14em tracking, blue-500. Nothing smaller than 12px.
Logo: rounded square with blue gradient, white trident over a light-blue wave line. Use an inline SVG recreation in the nav and as the favicon. Wordmark POSEIDON in Lato 800, 0.12em tracking.
Overall look: deep navy for authority, bright blue for action, large light-blue calm surfaces. Dark-navy hero that transitions into light sections (blue-50 background).

# COPY RULES (strict)
Never use the words: illegal, suspect, guilty, smuggler. Use "flagged for review", "pattern detected", "possible". Every flag shown in any visual carries a neutral "For review" chip (blue-100 fill, navy-700 text), never red. Every flag states its rule in plain words, e.g. "AIS off for 14 h, began 63 NM offshore (rule: 12 h or more, 50 NM or more)". Show times in UTC and say so. Caption the EEZ as "indicative, not a legal boundary". Footer credit: "Data from Global Fishing Watch (CC BY-NC 4.0); EEZ from Marine Regions (CC BY 4.0); coastline from Natural Earth."

# MOTION REFERENCES
1. https://www.usedrova.app/ : emulate its premium, buttery scroll feel: smooth inertial scrolling, pinned scenes, staggered text reveals, parallax depth, magnetic buttons, and section transitions that feel choreographed rather than stacked. (Reference screenshots/recording attached.)
2. Pinterest inspiration: [PASTE a 2-3 sentence description of what you like in the pin: layout, mood, colour, typography]. Match its composition and mood.

# HERO SECTION: THE OCEAN (the signature moment)
Full-viewport, fixed React Three Fiber canvas that persists behind the whole page and is driven by scroll progress.
- **Ocean**: custom ShaderMaterial on a large subdivided plane. Layered Gerstner/sine waves, fresnel colour blend (deep navy to blue-500 to blue-300 crests), soft sun specular glint, subtle foam on crests, animated normals, distance fog into a horizon haze. Calm, cinematic, slow. No mud-brown, no cartoon look.
- **Cargo ships**: 3 to 5 container/cargo vessels crossing at different depths and speeds, built procedurally (low-poly hull, bridge, stacked colour-varied containers) or from a small optimised GLB if you can generate one (under 300 KB, Draco-compressed). Each ship follows a gentle curved path, bobs and pitches with the wave height sampled from the same wave function as the shader, and leaves a fading wake (foam trail). Instance the containers.
- **The Poseidon twist**: overlay a thin "AIS layer" on the ships using drei `<Html>` or projected DOM labels: small monospace tag (fake MMSI, speed in kn), a thin tracked path line in blue-500. One ship "goes dark" mid-hero: its tag flickers, the ship dims, and a dashed amber gap line draws to where it reappears, with a For review chip: "AIS off for 14 h, began 63 NM offshore (rule: 12 h or more, 50 NM or more)". This is the product story told in 6 seconds. Mark all hero vessel data as illustrative.
- **Hero copy** (over the canvas, left-aligned, large): label "MARITIME INTELLIGENCE", H1 along the lines of "Every vessel. Every answer. Traceable." with a staggered mask/line reveal on load, a one-line subhead about plain-English questions for Nigerian waters, primary CTA "Request pilot access" (blue-600, white text, magnetic hover), secondary "Watch the 90-second demo". A "Scroll" indicator.
- Mouse parallax: camera and ships shift slightly with pointer. Respect reduced motion.
- **Scroll behaviour**: as the user scrolls the hero, the camera descends and tilts from a low horizon angle up into a high top-down chart view; water colour desaturates toward the blue-50 page background; ships become map markers (shapes from the symbology), then the canvas fades out into the light sections. Use a GSAP timeline scrubbed with ScrollTrigger and feed the progress into shader/camera uniforms via a ref (no React state per frame).

# PAGE STRUCTURE (single page, section anchors, scroll-snap-free but with pinned scenes)
1. **Nav**: transparent over hero, becomes blurred white after scroll. Logo lockup, anchors (Problem, How it works, Detection, Trust, Who it's for), CTA. Hide on scroll-down, show on scroll-up.
2. **Hero** (above).
3. **The Problem**: dark-to-light transition. Four large animated number counters (under 3%, $70M to $450M+, 2.19M barrels, $1.2B) with staggered reveal and one sentence each. Short line: "The data exists. The analysts and tools to read it don't."
4. **How it works (pinned scroll scene)**: one pinned viewport where a stylised Poseidon workspace mock (built in HTML/CSS/SVG, matching the blueprint layout: 56px navy top bar, 400px Ask panel, centre map, bottom dock with Results/Sources tabs, right drawer) assembles step by step as the user scrolls: (1) Ask: question types itself in the chat with a tool chip `ais_gaps, EEZ, last 90 days`; (2) See: map draws EEZ (dashed navy-700), 5 NM zone (red 12% fill, dashed), event markers pop in with correct shapes; (3) clicking a table row highlights the matching map marker (show the two-way link); (4) Sources: accordion opens with tool, arguments, dataset, licence, thresholds; (5) Report: "Generate briefing" produces a page with citation chips. Side step list with progress indicator that tracks the scroll.
5. **Detection rules**: four cards (AIS gap, Loitering, Encounter, Inshore-zone fishing) in a horizontal scroll-pinned track or a staggered grid. Each has an animated SVG micro-illustration using its marker shape and colour, the plain-words rule, and its citation (Global Fishing Watch caveat or Sea Fisheries Regulations 1992). Hover or focus expands the card.
6. **Trust**: split layout. Left: a briefing excerpt where each sentence ends in a citation chip; hovering a chip highlights a data row in a small table beside it. Right: three principles (tools not SQL, every flag "For review", nothing without a source). Include the honest blind-spots note.
7. **Who it's for**: five role cards (Fisheries monitoring officer, Revenue or cabotage analyst, Command-centre analyst, Security or operations manager, Researcher) with a one-line need each. Staggered reveal and subtle tilt on hover.
8. **Built for Nigeria**: data stays in Nigeria (Galaxy Backbone / Lagos data centre), Nigerian law built in, Nigeria Data Protection Act 2023, runs offline. Small animated schematic or map of the Nigerian coast (bundled Natural Earth GeoJSON rendered as SVG, no remote tiles) with EEZ outline drawing itself on scroll, and place pins: Lagos, Apapa, Tin Can, Lekki, Escravos, Bonny, Onne, Qua Iboe, Calabar.
9. **Data sources and licences**: tidy grid of the sources and their licences/credits.
10. **CTA**: navy-900 full-bleed section with the ocean shader echoing at low intensity, headline "See which vessels matter, and why.", buttons "Request pilot access" and "Watch demo", plus a simple email input (front-end only, Zod-validated, no backend; show a success state).
11. **Footer**: logo, anchors, the required data credit line, "All times UTC", "Prototype for the NIMASA BEAP National Innovation Hackathon, Track 09", team names (Akintunde Tawose David, Adebayo Peter Oluwagbemileke, David Akintunde, Praise Odeyemi).

# ANIMATION AND INTERACTION SPEC
- Lenis: `lerp ~0.08-0.1`, `smoothWheel`, touch left native on mobile. Sync with ScrollTrigger (`lenis.on('scroll', ScrollTrigger.update)`), use `ScrollTrigger.normalizeScroll` only if needed.
- Text: split lines/words, masked reveal (translateY 110% to 0, 0.8 to 1.1s, `power4.out`, 0.06s stagger). Section labels fade and track in.
- Pinned scenes with `scrub: 0.6 to 1` for smoothness. Keep durations proportional to scroll distance.
- Parallax layers at different speeds (data-speed attribute pattern).
- Counters tick with `gsap.to` on an object, using tabular numerals.
- Magnetic buttons, a custom cursor ring over interactive elements (desktop only, hidden on touch).
- Section-to-section transitions: the fixed canvas colour, camera and fog change via scrubbed uniforms so the ocean visibly "belongs" to the page.
- A thin scroll-progress bar in blue-500 at the top.
- Motion limited to smooth, calm easing; no bouncing or gimmicks. Everything respects `prefers-reduced-motion`: disable Lenis smoothing, replace the pinned scenes with static stacked layouts, freeze the ocean to a gentle slow loop or a still frame, and keep content fully readable.

# PERFORMANCE BUDGET
- 60 fps on a mid laptop; cap DPR at `Math.min(devicePixelRatio, 1.75)`; adaptive quality via drei `PerformanceMonitor` (drop wave segments and ship count, disable postprocessing when slow).
- One canvas only; pause rendering when the hero is far off-screen (`frameloop="demand"` or invalidate-on-scroll once the canvas is faded out).
- Lazy-load three/R3F code with `React.lazy` + Suspense; show a lightweight CSS gradient + static poster of the ocean while it loads, so the first paint is instant.
- No per-frame React state updates; use refs and uniforms.
- Initial JS (excluding the 3D chunk) under 200 KB gzipped; Lighthouse: Performance 85 or more desktop, Accessibility 95 or more, no layout shift from fonts (preload Lato subsets).
- Mobile (under 768px): reduce ships to 2, lower wave resolution, simplify pinned scenes into vertical stacked reveals, disable custom cursor.

# ACCESSIBILITY
Semantic landmarks (header, main, section with aria-labelledby, footer), a skip link, visible 2px blue-500 focus rings, keyboard access for every interactive element, AA contrast (use blue-600 for filled buttons with text, never white on blue-500), aria-hidden on decorative canvas, the full story available as real text, alt text or aria-labels on SVGs, aria-live where content updates.

# SECURITY AND GOVERNANCE
No API keys, no third-party runtime requests, render all text as plain text, no raw HTML injection, no analytics.

# PROJECT STRUCTURE
src/
  app/ (App, providers, Lenis + GSAP setup)
  scenes/ (OceanCanvas, Ocean (shader), CargoShip, Wake, AisOverlay, cameraRig)
  sections/ (Nav, Hero, Problem, HowItWorks, Detection, Trust, Audience, BuiltForNigeria, Sources, Cta, Footer)
  components/ (Button, Chip, ForReviewChip, CitationChip, Counter, SplitText, MagneticButton, MockWorkspace)
  hooks/ (useLenis, useScrollProgress, useReducedMotion, useIsMobile)
  lib/ (eventStyles, format, easing)
  state/ (useLandingStore)
  styles/ (tokens.css, tailwind.css)
  assets/ (logo svg, nigeria geojson)

# BUILD PHASES (commit after each; keep the app running at every step)
1. Scaffold, tokens, fonts, Tailwind, logo, Lenis + GSAP sync, Nav, section shells with placeholder copy.
2. Ocean shader + camera + one ship; then multiple ships, wakes, AIS overlay and the "goes dark" sequence.
3. Hero copy animation and scroll-driven camera/colour transition into the light sections.
4. Problem counters, then the pinned How-it-works scene with the mock workspace.
5. Detection cards, Trust split, Audience, Built for Nigeria map, Sources, CTA, Footer.
6. Reduced-motion and mobile fallbacks, performance pass, accessibility pass, build, then test the static build with the network disabled.

# DELIVERABLES AND ACCEPTANCE CRITERIA
- Runnable project (`npm run dev`, `npm run build`), plus NOTES.md with assumptions, performance numbers and what to tune.
- Hero shows a convincing moving ocean with cargo ships and the AIS "goes dark" moment within 2 seconds of load.
- Scrolling is smooth with no jank, snapping or double-scroll bugs; the camera/colour transition from the hero is seamless.
- All copy rules respected (grep the codebase for the banned words).
- No hard-coded hex values outside tokens.css and the event-style map.
- Works offline from the static build; reduced-motion and mobile variants verified.
- Code is typed, componentised and commented where the animation logic is non-obvious.

Start with Phase 1 now, and keep going phase by phase without waiting for approval.