# AGENTS.md — Crux

Guide for AI coding agents (Claude Code, Codex, Cursor, …) working in this repo.
Keep it current: when you change structure, scripts, or conventions, update this file in the same commit.

## Project overview

Crux is a web application built with **Next.js (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui**, deployed as a **Docker** container.
It is Vincent Wang's personal site: a terminal-style hero, CV sections, Markdown posts, a Setup page (hardware line art and the server-location globe), photos, and an availability status pill.

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, `src/` dir, Turbopack, `cacheComponents` enabled) |
| Language | TypeScript (strict), import alias `@/*` → `src/*` |
| Styling | Tailwind CSS v4 (config lives in `src/app/globals.css`, no `tailwind.config`) |
| UI | shadcn/ui, style `base-nova`, built on `@base-ui/react`; icons from `lucide-react` (brand icons from `@tabler/icons-react`) |
| Class merging | `cn()` from `@/lib/utils` (re-exports the `cn` package) |
| Markdown | `marked` (posts in `content/posts/`); AI translation via `@anthropic-ai/sdk` (dev, `npm run translate`) |
| Lint | ESLint 9 flat config (`eslint.config.mjs`, `eslint-config-next`) |
| Package manager | **npm** (`package-lock.json` is the lockfile — don't add pnpm/yarn lockfiles) |
| Deploy | Multi-stage `Dockerfile` using Next.js `output: "standalone"` |

## Directory structure

```
.
├── src/
│   ├── app/                 # App Router: routes, layouts, route handlers
│   │   ├── layout.tsx       # Root layout (fonts, <html>/<body>)
│   │   ├── page.tsx         # Home page "/"
│   │   ├── globals.css      # Tailwind v4 + shadcn theme tokens (CSS variables)
│   │   └── api/health/      # GET /api/health → {status:"ok"} (Docker healthcheck)
│   ├── components/
│   │   └── ui/              # shadcn-generated primitives (managed by shadcn CLI)
│   └── lib/
│       └── utils.ts         # cn() helper
├── content/posts/           # Markdown blog posts (<slug>.md)
├── public/                  # Static assets served from "/"
├── components.json          # shadcn CLI config (aliases, style, base color)
├── next.config.ts           # Next config (standalone output, turbopack rules)
├── Dockerfile               # deps → builder → runner (node:22-alpine, non-root)
├── docker-compose.yml       # Local/production compose, port ${PORT:-3000}
├── .env.example             # Committed env template; real values go in .env (ignored)
├── AGENTS.md                # This file
└── CLAUDE.md                # Claude Code entry point → imports AGENTS.md
```

Conventions for new code:
- Feature components → `src/components/<feature>/`; shared hooks → `src/hooks/`; non-UI logic → `src/lib/`.
- Prefer Server Components; add `"use client"` only where interactivity is needed.
- Don't hand-edit files in `src/components/ui/` beyond small tweaks — regenerate with the shadcn CLI.

## Commands

```bash
npm run dev        # dev server on http://localhost:3000
npm run build      # production build (also type-checks)
npm run start      # serve the production build
npm run lint       # ESLint
npm run translate  # AI-translate posts (needs ANTHROPIC_API_KEY); see Posts

npx shadcn@latest add <component>   # add a shadcn/ui component into src/components/ui

docker compose up -d --build        # build & run the container
docker build -t crux . && docker run -p 3000:3000 crux
```

**Asset scripts:** these run on your machine only when assets change, and their output is committed.
The Docker build and the deployed server never need them, nor the tools they use.

| Script | Run when | Needs | Writes |
| --- | --- | --- | --- |
| `python3 scripts/measure-logos.py --trim` | a logo in `public/logos/` is added or replaced | `rsvg-convert` (`brew install librsvg`), Pillow (`python3 -m pip install pillow`) | trimmed logo files, `src/lib/logo-metrics.ts` |
| `scripts/gen-uptime-hdr.py` + `avifenc` | the uptime HDR sprites change | Python, `avifenc` (libavif) | `public/uptime/hdr-*.avif` |
| `node scripts/gen-land-mask.mjs <deps-dir> src/lib/land-mask.ts` | the globe's land mask changes | Node, plus `world-atlas@2` and `topojson-client@3` installed in a separate folder (see the script's header) | `src/lib/land-mask.ts` |
| `npm run translate` | a post is added or edited | `ANTHROPIC_API_KEY` | `content/posts/<slug>.<lang>.md` |

**Deploying:** the logos and the status lights add no new build steps. The only new runtime
setting is `UPTIMEROBOT_API_KEY` (see Environment variables), which must be set by hand on the
deployment. Without it the status lights are simply hidden.

Before committing, run `npm run lint` and `npm run build`; both must pass.

**After every change, redeploy the container** so the maintainer can view and debug the latest version:

```bash
docker compose up -d --build && curl -fsS http://localhost:3000/api/health
```

The running container is named `crux` and serves http://localhost:3000.

## Hero (first screen)

`src/components/showcase/hero.tsx`, with copy in `site-data.ts` → `hero`. It is at least one *large*
viewport tall (`min-h-lvh`, i.e. browser toolbars retracted) so the next section never peeks in on iOS
Safari, whose toolbars collapse or float over the page. The scroll hint's bottom margin adds
`100lvh - 100svh`, which keeps it above the toolbar while the toolbar is shown (the offset is 0 on desktop).
The rest of the page starts at `#content` below it. It is terminal-styled: monospace
JetBrains Mono (`font-mono`, loaded via `next/font` in `layout.tsx`), a `$ whoami` prompt, and a blinking
caret. The copy is **British English** (`lang="en-GB"` on the section).

Responsive design is **mobile-first, not just scaled down**:
- **Phones:** the content block is vertically centred, slightly above centre (`pb-[6svh]`). Roles stack as a list, and a dashed divider sits above the intro. Touch targets are 40–44 px. Safe-area insets are respected (`viewportFit: "cover"` in `layout.tsx`).
- **`sm` and up:** the content block is vertically centred and the roles sit on one row.
- **Heading:** its size is fluid, `clamp(2rem, 10vw, 4.5rem)`, so the name fills a phone's width without wrapping.

Intro animation: pure CSS, no JS, and the whole sequence finishes in about 2 s. The `T` timeline at the top of `hero.tsx` sets each element's start time through the `--d` CSS variable. The prompt and heading type in character by character (`.hero-char`). The roles, the intro and the scroll hint fade and rise into place (`.hero-rise`). The caret appears when typing ends and then blinks (`.hero-caret`). The keyframes live in `globals.css`. All of it is turned off under `prefers-reduced-motion`. The name stays editable after the intro; it is the hidden way into `/admin` (see Availability → Admin page).

## CV sections (middle of the home page)

Between the hero and the photos, `page.tsx` renders About, Experience, Projects, Skills, Education and
Certifications from `src/components/showcase/cv-sections.tsx`. Each uses the shared `Section` frame
(`section.tsx`): a mono `$ command` line and the title, in a left column from `lg` up, stacked above the content below that (phones, iPad portrait). In About the portrait floats right of the opening paragraphs and the text wraps under it; on phones it sits above the text.
Section bodies are separated by top borders.
**Column width** grows with the screen so wide windows aren't mostly margin: `max-w-5xl` (64rem), `xl:` 72rem,
`2xl:` 84rem (`page.tsx`; the photo header matches, its spread gets 68 / 72 / 84rem). On `2xl` the title
column widens to 12rem. About's text is capped at 52rem (with the photo) to keep a readable line length.
- All copy comes from Vincent's CV and lives in `site-data.ts` (`profile`, `experience`, `projects`,
  `skillGroups`, `education`, `certifications`). It is in **British English**.
- The CV's phone number and referees are deliberately **not** published on the site.
- Keep the look monochrome and quiet: muted labels, mono dates, outline/secondary badges, no colour accents.

**About** (`About` in `cv-sections.tsx`)
- Up to three short paragraphs (`profile.intro`), at most four highlight tags (`profile.tags`), then the contact links.
- **Contacts** (`profile.contacts`): each row is icon + "Name:" + link (two columns from `sm`). Icons come
  from `@tabler/icons-react` (outline set with brand marks; lucide has none), mapped in `CONTACT_ICON`.
  Add a new kind there and in the `Contact["icon"]` union. Set `lang` on a non-English value.
- **Portrait:** `profile.portrait` (`src`, `alt`, `width`, `height`, optional `position`, plus `place`
  lines and a `taken` date for the back). The file is `public/portrait.jpg`. `portrait-card.tsx` draws it
  as a white-bordered print.
  - The frame is always 3:4. A 4:3 original needs no re-export: `object-cover` crops it, centred on
    `position` (CSS `object-position`).
  - Right column from `sm` up (11 rem, 14 rem from `md`); above the paragraph on phones (10 rem wide).
  - **3D tilt:** desktop with a mouse only (`TILT_QUERY`: hover, fine pointer, ≥ 640 px, no reduced
    motion). While the mouse is anywhere over the About section, the card turns to face it, up to
    `MAX_TILT` (9°), with a soft glare that follows. Each frame eases `EASE` of the way to the target,
    and it settles flat when the mouse leaves. Phones and touch screens get a straight, still photo.
  - **Flip:** click, Enter or Space turns the card over (`rotateY(180deg)`, 700 ms ease-in-out) to show a
    map pin, the place (first line as the headline) and the date in British format; again turns it back.
    The button has `aria-pressed` and a label that says what it will do. A small ↻ badge on the photo
    hints that it turns. Reduced motion flips instantly.
  - While `portrait` is `null`, a "VW" monogram placeholder is shown.
- **Scroll-in:** the section is wrapped in `<Reveal>`, like every section (see Motion). The photo also
  grows from 94 % and its image settles from 112 %.
- **Hero hand-off:** the hero's content block has `.hero-exit`, a scroll-driven animation
  (`animation-timeline: scroll(root)`, over the first 70 svh) that eases it up, shrinks it to 96 % and
  fades it out as About comes in. It is skipped where scroll timelines are unsupported.

### Experience

Mirrors the LinkedIn Experience section, newest first, but **leaves out Peer Learning Support** on
purpose. Each entry (`experience` in `site-data.ts`) has a role, organisation, place, period, an
optional `note` line and **one short `summary` paragraph** (no bullet lists).
- **Logos:** `org-logo.tsx` draws each organisation's mark before the entry, bare on the page (no
  tile or border). The marks are official artwork cropped to the mark (sources listed in the file),
  kept as files in `public/logos/`: `<key>.svg` or `.png`, plus `<key>-dark.svg` where the dark theme
  needs other colours (CfAA's own dark-logo colours, the Uber wordmark in near-white).
- **Optical sizing:** an algorithm sizes every mark so that all of them read at the same visual size,
  whatever their shape.
  - **Principle:** two marks look the same size when the convex hulls of their *visible* parts have
    the same area. Bounding boxes don't work for this, because a disc fills less of its box than a
    shield does. Ink doesn't work either, because an open wave still reads as one shape.
  - **Measuring:** `scripts/measure-logos.py` renders each file and crops it to its ink (`--trim`).
    For each theme it weighs every pixel by alpha × its lightness contrast (CIE L*) with that theme's
    page background, so white on white or black on near-black counts as unseen. It then takes the
    convex hull of the visible pixels. The generated `src/lib/logo-metrics.ts` stores `aspect` and
    `footprint.light` / `footprint.dark`: the hull's area as a share of the file's box.
    - For example, a disc's footprint is 0.80, a shield's about 0.83, and the open Woolworths wave's
      0.77. A part that vanishes on one theme (white on white) shrinks that theme's footprint, which
      enlarges the mark to compensate. Better still, give the mark a `-dark` twin, as UWA has.
  - **Formula** (in `org-logo.tsx`):
    - box area = `T² · footprint⁻¹ · elongation^-G`
    - width = `√(area · aspect)`, height = `√(area / aspect)`
    - `elongation = max(aspect, 1/aspect)`. `G` (0.35) trims long, thin marks a little, such as the
      Uber wordmark and CfAA's tall stack, because they spread their area out and read larger.
    - `T` is, per theme, the largest size at which every mark of the set fits its slot: 56 × 48 px
      for Experience and Education, 56 × 36 px for Certifications (see below).
  - **Per theme:** sizes are worked out for each theme and applied through CSS variables
    (`--logo-w` / `--logo-w-dark` …).
  - **Adding an organisation:** put its file in `public/logos/`, add its key to `OrgLogoKey` in
    `site-data.ts`, and run `python3 scripts/measure-logos.py --trim`. This needs `rsvg-convert` and
    Pillow.
- **Scroll-in:** the section is wrapped in `<Reveal>` (see Motion). Entries that arrive together are
  `--i` steps of 1.5 apart (about 105 ms); on a phone each entry comes in as it is reached. Its logo pops
  in a beat later, growing from 60 % and turning upright from -10° (`.reveal-logo` in `globals.css`).
  Reduced motion shows everything at once.

### Skills

`skill-grid.tsx`, data in `skillGroups` (`site-data.ts`). The whole stack reads at a glance in a
few lines: one row per group (label on the left from `sm`, above on phones), then a wrap of icon
chips. Never one tag per line.
- **Icons:** Tabler outline icons only, for one stroke style: the brand mark where a tool has one
  (Windows, Docker, Python …), a plain symbol otherwise (a CPU for hardware, a shield-lock for
  WireGuard). Each skill names an `icon` key; `SKILL_ICON` maps keys to components. To add one,
  add the key to the `SkillIcon` union and to `SKILL_ICON`. Monochrome, like the rest of the site.
- **One style:** every chip looks the same: outlined like the project badges, text in 80 % ink and
  the icon muted until hover. No "weekly / used" tiers.
- **Size:** chips are 26 px tall on phones (28 px from `sm`), so the section fits one phone screen.
- **Motion:** each row scrolls in through `<Reveal>`, then its chips pop in one after another
  (`.skill-chip` in `globals.css`: from 80 %, `--j` × 35 ms after the row). On hover a chip
  inks in and its icon tilts and grows a little.

### Education

Built the same way as Experience: each entry (`education` in `site-data.ts`) has a `detail` line
(specialisation, result) and **one short `summary` paragraph**, with the institution's mark before it
and the same staggered `<Reveal>` with the logo popping in. Both degrees stay listed, although
LinkedIn shows only UWA.
- **Logos:** the same optically sized marks.
  - **UWA:** the crest only, with the wordmark paths removed, in two versions.
    - Light theme: `public/logos/uwa.svg`, the positive logo for light backgrounds, with a blue
      ribbon and white lettering.
    - Dark theme: `public/logos/uwa-dark.svg`, from uwa.edu.au's reversed crest, with a white ribbon
      and blue lettering. On white it would vanish.
  - **JSUT:** `public/logos/jsut.png`. JSUT only publishes its emblem as a raster inside an SVG, so
    it is cropped on its transparent background, 128 px tall, with a 64-colour palette.

### Certifications

Each entry (`certifications` in `site-data.ts`) has a name, `issuer`, `logo`, date and optional
`note`. The issuer's mark sits before it, with the issuer (and note) on a muted line under the
name, and the same scroll-in with the logo popping in.
- **Logos:** CompTIA, Oracle, Neo4j and GitHub are the Simple Icons paths in each brand's colour
  (Oracle in its current Oracle Red; GitHub near-black / near-white per theme, as `github-dark.svg`).
  Galaxy Training Australia (RSA) is its oval "GTA" mark, traced with potrace from a 2000 px
  black-and-white JPG supplied by the owner (their site blocks automated downloads); near-black /
  near-white per theme like GitHub (`gta.svg` / `gta-dark.svg`).
  AWS is the Simple Icons path too (from v13), with
  navy lettering (near-white in `aws-dark.svg`) and the orange smile.
- **Their own slot:** `<OrgLogo size="sm">`, 56 × 36 px, as wide as the Experience slot so the logo
  columns line up, but shorter for the compact rows. Optical sizing works the same way, but `T`
  is worked out over the certification marks alone, so the wide CompTIA wordmark can't shrink the
  Experience and Education marks (which use `size="md"`, 56 × 48).

### Projects → featured four and the fold

The home page shows only the projects marked `featured: true` in `projects` (`site-data.ts`), in
data order; keep it to four: Crux, Personal Home Lab, AutoMailing and the Smart Plant Caring System.
Every other project folds away under a "Show N more projects" button (`project-more.tsx`).
- **Unfolding:** the region grows by a `grid-template-rows: 0fr → 1fr` transition (no height is
  measured), `--dur-4` with `ease-move`. The cards fade and rise in one after another
  (`.project-more-item`, `--j` × 70 ms after a 120 ms beat, `ease-enter`); the chevron turns over.
  Folding runs backwards in `--dur-3`, cards leaving together with `ease-exit`.
- **Clipping:** the region clips only while moving or folded, so open cards keep their shadows.
- **Folded = `inert`:** hidden cards are out of the tab order and the accessibility tree; the button
  has `aria-expanded` / `aria-controls`.
- **No jump:** folding while scrolled down into the extra cards first scrolls the section back into view.
- Folded cards don't use `.reveal` (they animate on unfolding instead). Reduced motion: instant.
- To promote a project, move `featured: true` to it (and off another).

### Projects → details panel

A project with `details` in `projects` (`site-data.ts`) opens into a details panel: so far Crux,
AutoMailing and the Smart Plant Caring System (IoT). Projects without `details` stay plain cards, or links
with `href`.

**Data:** `details` has these fields:
- `image` (optional): a photo in `public/projects/`, with its pixel size;
- `overview`: one paragraph;
- `sections`: short `{ title, items }` lists, such as "What I did";
- `stack`: a list of strings, shown as badges;
- `links` (optional): a list of `{ label, href }`. The card's own `href` is added as "View
  project" unless one of these links already points there;
- `morePages` (optional): extra pages, see below.

**One page first.** Everything goes on a single page:
- The photo is never cropped: it always shows whole, at its own aspect ratio.
  - From `sm` up it sits on the left, filling its column and vertically centred against the text.
  - On phones it is centred above the text. Its height is whatever fits the panel's width, but at
    most 42 svh: `h-[min(42svh, (100vw − 4.5rem) × h/w)]`, with the width following from
    `aspect-ratio`.
- The text column has the title, kind and period, then the overview, the sections, the stack and
  the links. GitHub links get the GitHub mark.
- Keep the copy tight so that it fits. The IoT copy comes from its GitHub README and the commit
  history (Vincent's own part).
- **AutoMailing** lives in a **private** repository, so its card has no `href` or GitHub link (visitors
  would get a 404). Its copy comes from the repo's `docs/job-mail/`. Internal hostnames, webhook paths
  and where secrets are kept are deliberately left off the site. It uses `morePages` for a "Safety" page. Keep its copy
  objective and impersonal: what the system is and does, with no backstory or first person.
- Without an `image` (Crux) the panel is the text column alone, and narrower: at most 640 px
  (`data-panel-max` on the page body, read by `project-flip.tsx`), about 80 characters a line.

Only a project with more to say (such as the home lab's several services) sets `morePages`. The
panel then becomes a `ProjectPager` (`project-pager.tsx`):
- The pages sit in a horizontal scroll-snap track, so a swipe turns them natively.
- The bottom bar has ‹ › buttons, the page name with "n/N", and one dot per page. ←/→ also turn
  pages.
- The pager returns to page 1 on each open. Pages that aren't showing are `inert`.

**Phones:** the panel can be up to the full screen height, less 16 px gutters, and a page that is
still too long scrolls vertically. A fade at its bottom edge (`.details-more` in `globals.css`)
says there is more: it is driven by the page's own scroll timeline, so it fades out as you reach
the end, and it never shows when everything fits.

**Panel size:** centred, up to 820 px wide, and as tall as its content, measured once at the final
width. For a pager the height is the tallest page's. The cap is 640 px on desktop.

**Card hint:** `details-hint.tsx` tucks "↻ Details" into the bottom-right corner of the
description, in the space the last line leaves free.
- If there is no room for the word, it shows only the rotate icon. If there is no room at all, the
  icon goes on its own line.
- It measures the last line with a `Range` and re-measures on resize.
- The icon turns half a circle when the card is hovered.

**Motion** (`project-flip.tsx`, a "container transform" with the Web Animations API; no 3D):
- One box, with the card's surface, border and corners, grows from the card's place in the grid
  to the panel. Its `left`, `top`, `width` and `height` animate over `OPEN_MS` (`DUR[4]`, 560 ms), on the
  `move` curve. The page behind blurs in through `::backdrop`.
- **Nothing inside reflows.** The card's content keeps the card's exact size and the details keep
  the panel's exact size, both pinned to the box's centre and clipped by it.
  - The card's content fades out in the first 30 %.
  - The details fade in and rise 10 px over the rest.
- Closing runs it backwards over `CLOSE_MS` (`DUR[3]`, 420 ms) on the `swap` curve: the details fade out first, and the card's
  content fades back in at the end.
- The card in the grid is hidden while its twin is out. Reduced motion opens and closes instantly.
- **Backdrop:** every animation started is kept in `running` and cancelled by `stop()`. A finished
  `fill: "forwards"` animation on `::backdrop` would otherwise keep applying opacity 0, which hid
  the blur on every open after the first.
- **Closing and focus:** Esc (animated through `onCancel`), the × button, or a click outside. On
  open, focus moves to ×, so that Esc and ←/→ land in the dialog. On close, focus returns to the
  card. The page can't scroll while the dialog is open.
- Don't transform the `<dialog>` itself.

### Projects → status lights (Crux, home lab, AutoMailing)

A project card with `uptime: { monitor, subject }` in `projects` shows three small lights in its
description row: bright green, orange or red only. `monitor` is the UptimeRobot monitor ID (the number
in its dashboard URL); `subject` names it in the spoken label ("Website status, online. …").

| Card | Monitor | Host |
| --- | --- | --- |
| Crux | `804588170` | vincentwang.au |
| Personal Home Lab | `804697004` | nas.vincentwang.au |
| AutoMailing | `804841606` | the n8n health webhook (`/webhook/jobmail-health`); hostname kept off the site |

The three lights are a **timeline of the last 24 hours**: three 8-hour blocks, oldest on the left,
newest on the right (16–24 h ago · 8–16 h ago · last 8 hours). The breathing wave runs the same way,
so it reads as time moving forward. Every light uses the same scale:

| Colour | Uptime in that 8-hour block | Meaning |
| --- | --- | --- |
| Green | ≥ 99.9 % | no downtime (under half a minute) |
| Orange | ≥ 90 % | a short outage (up to about 48 minutes) |
| Red | < 90 % | a long outage |

So all green means "no downtime in the last day", and an outage moves one light to the left every 8
hours until it drops off. Hovering shows each block's downtime in words ("Down about 25 min"), and
the group has a full spoken label.
- **Breathing wave:** a slow wave of light flows left to right, then the row rests until the
  next wave.
  - **One value drives everything:** each light animates one registered number, `--breath`
    (`@property`, 0 = rest, 1 = peak). It sets:
    - a slight swell, to scale 1;
    - the coloured glow's radius and strength;
    - **dark theme:** core opacity 0.35 → 1 and a white-hot centre (up to 45 % white);
    - **light theme:** never faded, since opacity or white turns the light grey or pastel on a
      white page. The core goes from a deep, saturated tone (up to 34 % black) to its vivid
      colour, with a glossy highlight at the peak and a thin darker rim like an LED bezel;
    - on HDR screens, the HDR sprite's opacity, which appears only above 0.6.
  - **Curve:** the "breathing LED" curve, exp(sin t) normalised to 0–1, sampled into a `linear()`
    timing function. It gives a slow inhale, a short bright peak and a long dim rest.
  - **Timing:** `--uptime-cycle` is 4 s, which is 15 breaths a minute, within the human 12–20
    range. `--uptime-step` is 0.45 s: each light runs that far behind the one on its left, using
    negative delays from `--i`, so the wave is already moving on load.
  - **Reduced motion:** no animation; `--breath` stays at 0.8.
  - **Colour:** each light's colour comes in through `--c`.
- **HDR peak:** on HDR displays (`@media (dynamic-range: high)`), an HDR glow sprite fades in only
  around each light's brightest moment (driven by `--breath`). Brighter-than-white CSS colours don't
  ship in any browser yet, so the native route is an HDR *image*. The sprites are
  `public/uptime/hdr-<colour>.avif`: 64×64, about 850 bytes each, PQ transfer, BT.2020, 10-bit with
  alpha. Each has a disc peaking at 3× SDR reference white and a soft halo.
  - They are drawn with a plain `<img>` with `dynamic-range-limit: no-limit`. next/image would
    re-encode them and drop the HDR metadata.
  - SDR screens skip the sprite entirely, and reduced motion turns off both the breathing and the HDR
    peak.
  - Regenerate the sprites with `scripts/gen-uptime-hdr.py` plus `avifenc`; the usage is in the
    script's header.
- `src/lib/uptime.ts` collects every card's monitor ID and fetches them all in **one**
  `POST https://api.uptimerobot.com/v2/getMonitors` call (`monitors=id-id`, `custom_uptime_ranges` for
  the three 8-hour blocks), server-side, at most once per 5 minutes per process. A failed call keeps the
  last good reading. `getUptime(monitorId)` reads from that shared result.
- `uptime-dots.tsx` renders at request time (`connection()` inside `<Suspense>`), so the rest of
  Projects stays static. No key or no data → nothing is rendered.
- **Maintenance:** `uptime.maintenance: true` (set on the home lab) marks a service that goes down on
  purpose. Whenever its monitor isn't up, the card's top-right corner shows an outlined "🔧 Under
  maintenance" badge in place of the period (`UptimeCorner`, request time inside `<Suspense>`, falling
  back to the period), and the lights' tooltip and spoken label add "Currently under maintenance". The lights keep their
  colours.
- Needs `UPTIMEROBOT_API_KEY` (see Environment variables). To add lights to another card, give it
  `uptime: { monitor, subject }`; nothing else changes.

## Motion (whole site)

Every animation draws on one set of tokens, so the site moves as one thing. The photo spread and
its lightbox keep their own tuned values for now.

| Token | Value | Used for |
| --- | --- | --- |
| `enter` | `cubic-bezier(0.16, 1, 0.3, 1)` (expo-out) | something arriving or settling: scroll-in, hero intro, lightbox open, details content |
| `move` | `cubic-bezier(0.2, 0, 0, 1)` (emphasised decelerate) | something on screen changing place or size: the project panel, the availability panel, indicators |
| `exit` | `cubic-bezier(0.4, 0, 1, 1)` (accelerate) | something leaving: backdrops and chrome fading out |
| `swap` | `cubic-bezier(0.65, 0, 0.35, 1)` (symmetric) | one state turning into another in place: closing back into a slot, the portrait flip, the theme circle |
| `dur-1` / `2` / `3` / `4` | 150 / 240 / 420 / 560 ms | feedback · small UI · panels and images · large surfaces and the whole page |

- **Where they live:** CSS in `globals.css` (`--ease-*` in `@theme static`, so `ease-enter` etc.
  are Tailwind utilities; `--dur-*` on `:root`, used as `duration-(--dur-2)`). JS in
  `src/lib/motion.ts` (`EASE`, `DUR`, `prefersReducedMotion()`). Keep the two lists identical.
- **Rules of thumb:** opening uses one step longer than closing (`dur-4` open, `dur-3` close).
  Colour and hover feedback uses `dur-1`. Don't add one-off curves; pick the token whose meaning fits.
- **Scroll-in** (`reveal.tsx` + `.reveal` in `globals.css`): every home section from About on, and
  every Setup section, is wrapped in `<Reveal>`. `Section` headers carry `.reveal`, and so do the items inside (paragraphs,
  entries, cards, skill rows, certifications, the globe).
  - Each `.reveal` that starts below the fold waits ("wait": faded, lowered, blurred) and rises in
    on `enter` the first time *it* reaches the viewport. On a phone a long section therefore comes
    in piece by piece as you scroll; on a wide screen, items that arrive together (cards side by
    side) are staggered by their `--i` order, relative to the first of the batch, 70 ms per step and
    at most 480 ms.
  - Phones rise 1 rem with a 3 px blur; from `sm` up, 1.5 rem and 6 px. Blur is the costliest part.
  - Items carried past the screen by a fling or an anchor jump are shown at once.
  - Server HTML is fully visible, items already on screen at load never hide, and reduced motion
    never hides anything.
  - Variants: `.reveal-photo` / `.reveal-zoom` (portrait), `.reveal-logo` (Experience, Education),
    `.reveal-scale` (the globe).
- **Reduced motion:** every animation is off or instant.

## Site bar (every page)

`src/components/site/site-bar.tsx` is the single top bar, used by the hero, every `/posts` page and `/setup`,
so nothing moves between pages.
- **Padding:** the parent provides the side padding: `max(1.25rem, safe-area)` on phones and
  `sm:px-10` from `sm` up. The bar itself sets the top padding.
- **Navigation lives in the bar.** There are no extra back buttons under it.
- **Home (`<SiteBar />`):**
  - Left: `~/crux`, hidden on phones, then the **Posts** and **Setup** pills (book / CPU icon plus a
    label, 40 px tall on phones).
  - Right: the availability pill and the theme toggle.
  - The hero also has a solid "Read my posts →" button under the intro (`T.cta`).
- **Deeper pages (`<SiteBar crumbs back />`):**
  - Left: the path as a terminal-style breadcrumb: `~/crux/posts` on the list, and
    `~/crux/posts/<slug>` on a post.
    - Each earlier part is a link.
    - The last part is the current page; on narrow screens it is truncated with an ellipsis.
  - Right: one labelled back button and the theme toggle.
    - On `/posts` and `/setup` the button reads "← Back to home".
    - On a post it reads "← All posts", or "← 全部文章" in Chinese.

## Posts (blog)

Short articles written in Markdown, kept off the home page. You reach them through the site bar's
**Posts** pill or the hero's "Read my posts" button.

| File | Role |
| --- | --- |
| `content/posts/<slug>.md` | The original post, in English or Chinese. Frontmatter: `title`, `date: YYYY-MM-DD`, `summary`, and `lang: en` or `lang: zh` (default `en`). The file name is the URL slug. |
| `content/posts/<slug>.<lang>.md` | An AI translation, written by `npm run translate`. It has the same frontmatter plus `translatedFrom` and `sourceHash`. You can review or hand-edit it. |
| `public/posts/<slug>/…` | The post's images. Link them as `![alt](/posts/<slug>/file.jpg "Caption")` and `chmod 644` them. |
| `src/lib/posts.ts` | Loads posts with `getAllPosts`, `getPost(slug, lang?)` and `getAlternateVersions`, all `"use cache"`. It parses the frontmatter, renders the Markdown with `marked`, and resolves language versions. |
| `src/components/posts/post-view.tsx` | One post in one language: the header, body, repost notice and contents list. It is shared by both post routes. |
| `post-list.tsx`, `post-shell.tsx`, `back-link.tsx`, `post-language.tsx`, `post-copyright.tsx`, `post-image-zoom.tsx`, `post-toc.tsx` | The building blocks: the list, the page frame, the back buttons, the language pill, the repost notice, the image lightbox and the contents sidebar. |
| `src/app/posts/page.tsx`, `[slug]/page.tsx`, `[slug]/[lang]/page.tsx` | The routes. They are statically generated; an unknown slug or language calls `notFound()`. |
| `scripts/translate-posts.mjs` | The AI translation script (see below). |

**Languages (English first)**
- **Supported languages:** `LANGS` lists them, currently `en` and `zh`.
- **Default URL:** `/posts/<slug>` shows the English version when there is one, whether original or
  translated. Otherwise it shows the original.
- **Other languages:** these live at `/posts/<slug>/<lang>`, for example `/zh`. Requesting the default
  language under its long URL redirects to the short one.
- **The one control:** a pill naming the other language ("中文" or "English") sits under the summary.
  With more languages later, it becomes a row of the same pills.
- **Translated versions:** they say so, for example "Translated from Chinese by AI · read the original",
  and link back to the original.
- **Localised chrome:** the back buttons, reading time, date, contents title and repost notice all
  follow the post's language. `<article lang>` is `en-GB` or `zh-CN`.
- **Adding a language:** add it to `LANGS`, `LANG_NAME`, `LANG_NAME_IN` and `HTML_LANG` in
  `posts.ts`, and to `LANGS` and `LANG_NAME` in the script.

**AI translation** (`npm run translate`)
- **What it does:** for each original, it writes `<slug>.<other>.md` for every other language. The
  translation is done with Claude through `@anthropic-ai/sdk`, a dev dependency.
  - Model: `claude-opus-5-5`.
  - It streams the response and uses server-side refusal `fallbacks: "default"`.
- **Skipping up-to-date translations:** a translation stores the original's `sourceHash`, the first 16
  hex characters of the SHA-256 of the whole file. Translations whose hash still matches are skipped.
- **Options:** add slugs to limit the run, or `--force` to redo everything.
- **When it runs:** on your machine at authoring time, never at request time and not in Docker.
- **Credentials:** `ANTHROPIC_API_KEY` or an `ant auth login` profile.
- **Afterwards:** review the output, commit it and redeploy.

**Markdown rendering**
- GFM.
- `##` and `###` headings get stable slug ids, a `#` anchor on hover, and an entry in the contents list.
- An image becomes a `<figure>` with lazy loading; its Markdown title becomes the `<figcaption>`.
- External links open in a new tab.
- Raw HTML is allowed, because the posts are authored in this repo.

**Typography:** the body is styled by `.post-prose` in `globals.css`.
- Sans-serif at 17 px with line-height 1.8, a measure of about 68 ch, and a monochrome palette.
- Code, captions and meta text use the mono font.

**Layout**
- **Back buttons:** they live in the site bar. A post also ends with "← Back to all posts" under the
  licence notice, so readers who reach the end don't have to scroll back up.
- **Contents sidebar:** from `lg` up, a sticky contents list sits on the right.
  - Scroll-spy marks the section being read (the last heading above 30% of the viewport).
  - A 1 px indicator glides to the active entry.
- **Reading progress:** a 2 px line across the top, made with `animation-timeline: scroll(root)`.
  - It shows only from `md` (48 rem) up. Mobile toolbars made it flicker, so phones don't get it.
  - It is hidden in browsers without scroll-driven animations.

**Licence notice** (`post-copyright.tsx`)
- Every post is licensed under **CC BY 4.0**, and the notice under each post says so, linking to the
  licence deed in the post's language:
  - English: <https://creativecommons.org/licenses/by/4.0/>
  - Chinese: <https://creativecommons.org/licenses/by/4.0/deed.zh-hans>
- It invites people to repost, share or adapt the post as long as they credit the author and link to
  the original.
- It shows the original's full URL and has a "Copy link" button.

**Image lightbox** (`post-image-zoom.tsx`): the same idea as the home page photo lightbox.
- **Opening:** post images are focusable buttons. Click, Enter or Space opens a native `<dialog>` with a
  blurred `::backdrop`.
- **FLIP:** the enlarged image starts exactly over the inline one (position, size and corner radius)
  and flies to the centre (`OPEN_MS`); closing flies it back (`CLOSE_MS`).
  - The inline image is hidden meanwhile.
  - The already-loaded URL is reused, so there is no flash.
- **Closing:** Esc, a click anywhere, or the close button.
- **Reduced motion:** opens and closes instantly.
- **Don't transform the `<dialog>` itself.** Animate the `<img>`.

**Transitions:** React `<ViewTransition>` on Next's route transitions.
- A post title shares the name `post-title-<slug>` between its list row and the post's `<h1>`, in every
  language, so it morphs into place (`.post-morph`, 420 ms, with a soft blur). Switching language morphs
  the title too.
- The body then rises in (`.post-enter`).
- Other content cross-fades through the root transition (220 ms).
- All of this is off under reduced motion.
- The theme toggle's "no root cross-fade" rule is scoped to `html.theme-switching`, which the toggle
  sets during its own transition, so the two never clash.

**Docker:** the runner image copies `content/`, because cached pages re-read the posts when they revalidate.

**Writing a post**
1. Add `content/posts/<slug>.md` with the frontmatter, including `lang` if the post is in Chinese.
2. Put any images in `public/posts/<slug>/`.
3. Run `npm run translate`, review the generated version, commit and redeploy.

## Setup page (`/setup`)

Development hardware, the servers and gaming, reached from the **Setup** pill in the home bar.

| File | Role |
| --- | --- |
| `src/app/setup/page.tsx` | The route. `PostShell` with `wide` (the home page's 64 / 72 / 84rem column), then Development, Servers (`GlobeSection`, moved here from the home page) and Gaming. Renders at request time from `getContent().gear`. |
| `src/lib/site-data.ts` → `GEAR` | Each device: `name`, `kind` ("Two-bay NAS"), `group` (`dev` / `gaming`), `art` (which drawing) and `specs` (`{ label, value }`). Editable in the dashboard as "Setup: devices". |
| `src/components/setup/device-art.tsx` | The line drawings, one per `GEAR_ARTS` key (laptop, desktop, headset, nas, sbc, console), on a 240 × 160 grid. Each is traced from photos of the real device (Wikimedia Commons; Synology's own DS220+ shot), so proportions, ports and controls sit where they really are. Strokes only, in four tones: body, quieter details, status-light dots in green, and green glow lines (the Xbox's lit top vent); the PC is a generic mini-ITX build (the real case isn't pictured); a `solid` stroke is filled with the page colour to hide what is behind it (Pi ports over the board edge, the graphics card over the motherboard). Every stroke is a `<path pathLength="1">` (no `<rect>` / `<circle>`: some browsers ignore `pathLength` on them). |
| `src/components/setup/device-list.tsx` | One row per device: drawing, then kind + name, then a spec list. Stacked on phones; drawing left from `sm`; three columns from `lg`. |
| `src/components/setup/draw-in.tsx` | Client: marks each `[data-draw]` row `data-drawn` when a quarter of it is on screen. |

- **Draw-in** (`.device-art` in `globals.css`): strokes run from offset 1 to 0 one after another
  (`--n` × 55 ms, 1.2 s each, `ease-enter`); the lights fade in at the end. The text beside them
  rises in through `<Reveal>`. The hidden start state sits under
  `@media (scripting: enabled) and (prefers-reduced-motion: no-preference)`, so without JS or with
  reduced motion the drawings are simply there.
- **A new kind of device** needs a drawing: add its key to `GEAR_ARTS` and its strokes to `ART`.
  A new device of an existing kind is just a dashboard entry.

## Photography & Travel (bottom of the home page)

`photo-section.tsx` wraps `photo-spread.tsx` (a client component) in the shared `Section` frame.
Photos come from `site-data.ts` → `PHOTOS` (`src`, `alt`, `place`, `date`, `width`, `height`). The
pixel size sets each print's aspect ratio, so 4:3, 3:4, square and panoramic shots all lay out
correctly.

- **Wide:** unlike the CV sections, the photo section is wider than the text column (inside the
  side gutters, which widen to 4 rem at `lg` and 6 rem at `xl`, up to 68 rem, so on large screens it sits only about 4.5 rem further out on each side than the text but never hugs the window edges). Its header still lines up with the other sections
  (`SectionHeader`), and `page.tsx` renders it after the `max-w-5xl` column.
- **Spread layout** (`src/lib/photo-layout.ts`, a pure function `layoutSpread(ratios, width, seed)`):
  - Every print has the same long edge; the short edge follows its aspect ratio.
  - Rows are tried from 1 upwards. The shuffled prints are split into balanced rows, and the long edge
    is chosen so the fullest row spans the width with neighbours overlapping by about `OVERLAP`. The
    first row count that keeps prints at least `MIN_LONG_EDGE` px and at least `TARGET_SHARE` (20 %) of
    the width wins (`MAX_LONG_EDGE` caps it). Phones get two prints per row. Desktops get two rows
    near the full 280 px (five per row with the current ten photos), rather than one strip of small
    prints.
  - Rows are justified across the width and overlap vertically by `ROW_OVERLAP`. Each print gets a
    random jitter and a tilt of `MIN_TILT`–`MAX_TILT` degrees.
  - **Visibility guarantee:** at least `MIN_VISIBLE` (40 %) of every print is covered by no other
    print. It is measured by sampling a grid over each tilted print against the union of all the
    others, so it holds whatever the stacking order. A failing attempt is retried with a derived seed
    and less jitter; the last attempt has no jitter or tilt and always passes.
  - **Randomness:** a new seed per page load (picked on the client). Resizing reuses the seed, so the
    spread reflows smoothly (`left/top/width` transitions) instead of reshuffling.
  - Tested over 300 seeds at widths 335–1700 px: never under 40 % visible, never overflowing,
    rows fill 92–98 % of the width, about 0.1 ms per layout.
- **Rendering:** `photo-spread.tsx` measures the list with a `ResizeObserver` and positions the prints
  absolutely from the layout. Before that (server HTML, no JS) they sit in a plain centred wrap. The
  placement order is also the initial stacking order. Hover or keyboard focus lifts a print to the top,
  straightens it and scales it up.
- **Entrance:** the first time the spread scrolls into view, the prints are dealt onto the table one by
  one in placement order (`DEAL_STAGGER_MS`). Each flies out from a pile in the middle (`DEAL_FROM` of
  the way), spinning and growing into place over `DEAL_MS` with an expo-out ease. The header rises in
  through `<Reveal>`. Reduced motion shows everything at once.
- **Lightbox:** clicking a print opens a native `<dialog>` (`showModal`).
  - The photo fills most of the screen: up to 92vw by 82svh.
  - The page behind is blurred through `::backdrop`, and page scroll is locked
    (`html:has(dialog[open])` in `globals.css`).
  - It closes with Esc, the close button or a click outside the photo. ←/→ and the caption arrows step
    through the photos.
  - **Open/close transition (FLIP, using the Web Animations API):**
    - On open, the lightbox image starts exactly over the clicked print, matching its position, size and
      tilt. It then flies to the centre and straightens over `OPEN_MS`, while the blurred backdrop fades in.
    - The caption and the close button fade in a moment later.
    - On close, the photo flies back into its slot over `CLOSE_MS`. If you stepped with ←/→, that is the
      current photo's slot.
    - While its photo is open, the print in the spread is hidden, so the two read as one object.
    - ←/→ steps with a short slide and fade.
    - Esc goes through the animated close: `onCancel` calls `preventDefault`.
    - **What flies is the print's own cached thumbnail.** The lightbox shows a placeholder: a plain
      `<img>` reusing the thumbnail's `currentSrc`. That URL is already loaded, so the photo is visible
      from the very first frame, with no white box and no waiting on the network.
    - The full-resolution `next/image` fades in over the placeholder on the native `load` event.
      Don't use next/image's `onLoad`, which waits for `decode()`.
    - Full-res files are preloaded on hover, focus and pointer-down, and the ←/→ neighbours are preloaded
      while the lightbox is open. Preloading uses `getImageProps`, with the same `lightboxSizes()` string
      as the render, so both resolve to the same URL.
    - The frame stays invisible over the print until the placeholder can paint, and only then do the
      print and the frame swap.
    - The lightbox image gets its size from the photo's aspect ratio, not from the loaded file. Without
      that, it lays out at 0 px before load and the FLIP measurement breaks.
    - **Photo is mapped onto photo:** the lightbox frame *is* the photo box, with the exact aspect
      ratio. The FLIP maps it onto the print's `<img>`, using unrounded computed widths, not
      `offsetWidth`. This keeps the last frame pixel-exact: a print's border box has a different aspect
      ratio from its photo, which caused a small jump at the end.
    - The lightbox's white border is the first `box-shadow` ring, outside the box, so it doesn't affect
      layout. It is the same `BORDER_PX` (6 px) as the print's padding.
    - During the transition, the ring, the corner radius and the drop shadow are counter-scaled
      (`frameStyle`, ÷ scale). On screen the border stays 6 px from start to finish, and it lands
      exactly on the print's border.
    - **Stacking is dynamic:** the `order` state lists the prints from bottom to top. The print last
      hovered, focused or opened (including by stepping) moves to the top and stays there, so a closed photo
      lands on top of the pile and never slides under its neighbours.
    - **Swipe:** in the lightbox, drag the photo with touch, pen or mouse. It follows the finger with a
      slight tilt. Releasing past `SWIPE_DISTANCE`, or after a flick faster than `SWIPE_VELOCITY`, changes
      photo: swipe left for the next one. Anything less springs back. The frame is `touch-none`, and
      pointer capture keeps tracking outside the photo.
    - Under reduced motion, everything opens and closes instantly.
  - Don't put transforms on the `<dialog>` itself. That would make it the containing block for the fixed
    close button, so animate the `<figure>` instead.
- **Photos:** real photos are JPGs in `public/photos/`. `next/image` serves them as resized WebP.
  `date` is optional.
  - Files must be world-readable (`chmod 644`). The Dockerfile also `chown`s `public/` to the non-root
    `nextjs` user, because uploads often arrive as mode 600, which made the image optimiser return 500.

## Availability (status pill in the hero bar)

The hero's top bar holds a status pill next to the theme toggle. It answers first, with the current
status and the next change, for example "● Unavailable · free 08:00" or "● Available · until 17:00".
Clicking the pill unfolds a panel that shows the coming week, from today through the same weekday next
week (for example Sat 14 to Sat 21). This is a rolling window of 8 days.

| File | Role |
| --- | --- |
| `src/lib/availability.ts` | Types, the `AvailabilitySource` interface, the date and time helpers, the standing weekly pattern, file storage, `getAvailability()`, `validateUpdates()` and `saveAvailabilityDays()`. |
| `src/components/showcase/availability-status.tsx` | Server wrapper. It renders the pill at request time, through `connection()` inside `<Suspense>`, so the rest of the hero stays static (the route is partially prerendered). The fallback is an empty pill outline. |
| `src/components/showcase/availability-pill.tsx` | Client component: the pill, the panel and the timeline bars. |
| `src/app/api/availability/route.ts` | `GET /api/availability` returns the same `AvailabilityWindow` as JSON (`no-store`). |

**Pill**
- It shows a coloured dot, the status, and a hint:
  - `until HH:MM` while available;
  - otherwise `free HH:MM`, or `free Mon HH:MM` when the next free time is another day.
- The dot pulses softly only while available.

**Panel**
- Each day is drawn as a free/busy timeline bar over 00–24, the Outlook / Google Calendar pattern.
  - Consecutive slots with the same status and note are merged into one segment (`segmentsOf`).
  - Past time is dimmed. A vertical line marks "now" on today's bar, and today's label is a filled pill.
- Below the bars, the selected or hovered segment is spelled out in words (`aria-live`), followed by a
  legend.
- Placement:
  - On phones the panel spans the hero bar, because the wrapper is only `sm:relative`.
  - From `sm` up it hangs from the pill's right edge and is `26rem` wide.

**Animation**
- Opening reveals the panel from the pill's corner. It animates `clip-path: inset(...)` together with
  opacity and scale (`OPEN_MS`).
- The day rows fade in one after another (`ROW_STAGGER_MS`). The panel header shows the local time and
  the date range.
- Closing reverses this, and `visibility` flips at the end.
- Reduced motion turns all of it off.

**Accessibility**
- The pill has `aria-expanded` and `aria-controls`.
- While closed, the panel is `inert`.
- Esc closes the panel and returns focus to the pill. Clicking outside also closes it.
- Every segment is a button with a full label, for example "Tuesday 10 November, 09:00 to 17:00:
  Unavailable, At work".
- Keyboard navigation uses a roving tabindex:
  - ←/→ move between segments.
  - ↑/↓ move to another day while keeping the time of day.
  - Home and End jump to the first or last segment.
- Colour is backed by lightness steps (the `--avail-*` tokens in `globals.css`) and by the text
  detail line.

**Data model**
- Storage holds blocks: `AvailabilityBlock { date, start, end, status, note? }`.
  - Times are local `"HH:MM"`, `end` is exclusive, and `"24:00"` is allowed.
- `getAvailability()` samples the blocks into slots of `AVAILABILITY_SLOT_HOURS` (1 or 2) between
  `AVAILABILITY_DAY_START` and `AVAILABILITY_DAY_END` (currently 0–24). The window starts today and runs
  for `AVAILABILITY_DAYS` days (currently 8).
- Overlaps take the most restrictive status. Time that no block covers falls back to `DEFAULT_STATUS`.
- Dates are `YYYY-MM-DD` strings in `AVAILABILITY_TIMEZONE` (`Australia/Perth`). Date arithmetic and
  formatting use UTC.

**Weekly pattern:** `weeklySource` in `availability.ts` fills every day not painted in the editor from
the `weekly` content section (default `weeklyAvailability` in `site-data.ts`: 02:00–08:00 unavailable
every day, 15:00–23:00 limited on Monday and Sunday, available otherwise). Change the permanent
schedule in the dashboard's "Weekly availability"; for a one-off change, paint that date.

### Admin page (`/admin`) and write API

The admin dashboard: every content section of the site (see "Content editing" below) plus the
availability painter, behind the hidden login.

**Hidden entry from the hero** (`editable-name.tsx`)
- "Vincent Wang!" in the heading types in with the intro, then stays editable like a terminal line.
  - You can click the name, or just start typing while the hero is on screen.
  - The caret always stays at the end.
  - Space only starts editing once you are already editing, so Space still scrolls the page.
- Anything typed after `admin@` is shown as `*`. The `admin@` prefix is case-insensitive (`Admin@`, `ADMIN@` …
  all work); the password itself is case-sensitive.
- Logging in:
  - Each change after `admin@` is debounced (`SUBMIT_DEBOUNCE_MS`) and posted to `POST /api/admin/login`.
    Enter submits immediately.
  - On success the name reads "access granted" and the page goes to `/admin`.
  - Esc, or leaving the field with a password attempt in it, puts the name back.
  - **Feedback:** a small hint under the name reports each outcome.
    - A wrong password after Enter shakes the name (`.name-shake`) and shows "wrong password".
    - Failed attempts made while typing stay silent.
    - A `429` shows "too many attempts".
    - A `5xx`, or an unreachable API, shows "admin login isn't available on this server". This is
      what you see when `ADMIN_PASSWORD` or `ADMIN_SESSION_SECRET` is missing from that deployment's `.env`.
  - **Paste:** pasting with nothing focused is routed into the name. Surrounding whitespace in the
    password is ignored on both sides.
  - **Input methods:** while an IME is composing (`isComposing` / keyCode 229), keys are left alone, so
    its Enter commits text instead of submitting. `compositionend` re-runs the update.
  - Input from a CJK input method is NFKC-normalised on both client and server, so a full-width
    "！" or "＠" counts as its ASCII form.
- How it is built:
  - The heading is two lines: "Hi, I'm", a `<br>`, then the name.
  - A transparent `<input>` (`tabIndex=-1`, kept off the tab order on purpose) sits over the name, so
    phones get a keyboard on tap.
  - `Typed` and `delay` live in `typed.tsx`, shared by the server hero and this client component.

**Auth** (`src/lib/admin-auth.ts`)
- **Password check:** the password is `ADMIN_PASSWORD`, compared on the server only, in constant time.
  It is never in the repo or the client bundle.
- **Session cookie:** a successful login sets `crux_admin`, an httpOnly, SameSite=Strict cookie
  valid for 12 hours.
  - Its value is `<expiry>.<HMAC-SHA256>`, signed with `ADMIN_SESSION_SECRET`.
  - It is marked `Secure` whenever the request arrived over HTTPS (directly or via `x-forwarded-proto`).
- **Re-verification:** `isAdmin()` re-checks the cookie in the `/admin` page and in every write. The
  `/admin` page reads the cookie inside `<Suspense>` and redirects to `/` without a valid session.
- **Rate limit:** 60 failed logins per client per 10 minutes, kept in memory, then `429`. Typing pauses
  each send an attempt, so one real login can count several times.
- **Logout:** `DELETE /api/admin/login`.

**Availability editor** (`src/components/admin/availability-editor.tsx`, the dashboard's last tab)
- Rows are the 8 days in the window, columns are hours.
- To paint: pick a brush (a status, plus an optional note of up to 80 characters), then click or drag
  across hours.
  - Painting works with mouse, pen or touch.
  - On a fast drag, every hour skipped within the row is filled in.
- Changed days are marked. "Save N days" sends them; "discard" reverts them.
- Notes show in each cell's tooltip and spoken label.

**Write API:** `PUT /api/availability`, admin session required.
- **Body:** `{ "days": [{ "date": "YYYY-MM-DD", "blocks": [{ "start", "end", "status", "note"? }] }] }`.
  - Each listed day is replaced whole.
  - An empty `blocks` array saves a day with no blocks, which is all `DEFAULT_STATUS`.
- **Validation** (`validateUpdates`):
  - Dates are `YYYY-MM-DD`.
  - Times are on the hour or half hour, with `start < end ≤ 24:00`.
  - Status is one of the three values.
  - A note is 80 characters or fewer.
  - Blocks don't overlap.
  - At most 31 days per request.
- **Responses:** `204` on success, `401` without a session, `400` for invalid input.

**Storage:** `fileSource` in `availability.ts` reads and writes `availability.json` in
`AVAILABILITY_DATA_DIR` (default `./data`, which is git-ignored).
- The file holds `{ days: { "YYYY-MM-DD": Block[] } }`.
- Writes are atomic: the file is written to a temp file, then renamed.
- Days more than 30 days old are pruned.
- A day that was never saved falls back to the standing weekly pattern (the `weekly` content section).
  To make unsaved days plain `DEFAULT_STATUS` instead, drop the template from `fileSource.getRange`.
- **Docker:** the image sets `AVAILABILITY_DATA_DIR=/app/data`, owned by `nextjs`.
  `docker-compose.yml` mounts the named volume `crux-data` there, so edits survive rebuilds.
- **Swapping storage:** to move to a database later, implement another `AvailabilitySource` plus a
  save function, then point `source` at it.

## Theme (light / dark)

Dark mode is the `.dark` class on `<html>` (Tailwind `@custom-variant dark`, tokens in `globals.css`).
- **Default follows the OS.** An inline script in `layout.tsx` (`themeScript`) runs before first paint: it
  applies `dark` when `localStorage["theme"]` is `"dark"`, or when nothing is stored and
  `prefers-color-scheme: dark` matches. It also sets `color-scheme` and keeps listening for OS changes. It
  exposes `window.__applyTheme`.
- **The toggle** (`theme-toggle.tsx`) stores an explicit choice. If the chosen theme equals the OS theme,
  it clears the key instead, so the page goes back to following the OS.
- **Switch animation:** the toggle is a round button. Clicking it runs `document.startViewTransition`, and the
  new theme grows out of the button as a `clip-path` circle on `::view-transition-new(root)` until it covers
  the viewport (`REVEAL_MS`). The default cross-fade is turned off in `globals.css`. Browsers without View
  Transitions, and reduced motion, switch instantly.
- `<html>` has `suppressHydrationWarning` because the script changes its class before hydration.
  `viewport.themeColor` tints the mobile browser chrome for each scheme.
- The dark palette is dark grey, not pure black: `--background` is `oklch(0.235 0 0)`, about `#1e1e1e` (VS Code dark), and cards and muted surfaces step up slightly. If you change the background, keep `themeColor` in sync.

## Content editing (admin dashboard)

Everything on the home page and the Setup page is editable from `/admin` without touching code or rebuilding.

| File | Role |
| --- | --- |
| `src/lib/site-data.ts` | The **defaults** for every section (and the types / option lists). |
| `src/lib/content-schema.ts` | Client-safe. `SECTIONS`: each section's fields (type, label, help, limits, patterns, pick-lists), and `validateSection()`, which checks *and cleans* a value (trims, drops empty optional values and unknown keys). Used by both the form and the API. |
| `src/lib/content.ts` | Server-only. `getContent()` = defaults with every saved section in its place; `saveSection()`, `resetSection()`, `getContentState()`. Storage: `content.json` in `AVAILABILITY_DATA_DIR` (the `crux-data` volume), `{ sections, updated }`, written atomically, cached by mtime. |
| `src/app/page.tsx` | Renders the whole home page at request time (`connection()` inside `<Suspense>`) from `getContent()`, so a save shows on the next load. Components take their content as props. |
| `src/app/api/content/[section]/route.ts` | Admin only. `PUT { value }` → `200 { value }` (cleaned) or `400 { errors }` keyed by path (`"2.details.overview"`); `DELETE` → back to the default. |
| `src/lib/media.ts`, `src/app/api/admin/media/route.ts`, `src/app/media/[name]/route.ts` | Image uploads (JPEG / PNG / WebP, ≤ 15 MB, pixel size read from the header) saved to `<data>/media/` and served at `/media/<name>` (immutable cache). Names are slugged with a random suffix. |
| `src/components/admin/admin-dashboard.tsx` | The dashboard shell: section list (pick-list on phones), unsaved dots, "edited" tags, `#section` in the URL, leave-page warning, log out. |
| `src/components/admin/content-editor.tsx` | The schema-driven form. |

**Sections:** Hero, About (paragraphs, tags, portrait, contacts), Experience, Projects (incl.
featured, uptime lights and the full details panel with extra pages), Skills, Education,
Certifications, Setup: devices, Setup: servers, Photos, Weekly availability — plus Availability by date.

**Editor UX** (plain on purpose: usability over looks):
- **Fields:** text (with a character counter), auto-growing long text, numbers, switches and
  pick-lists. Short lists (tags, stack, roles) are one per line; long ones (paragraphs, bullet
  points) are one box each with move / remove.
- **Entries:** collapsible cards with move up / down, duplicate and delete (deleting asks first),
  plus expand / collapse all.
- **Images:** an upload button that fills in the path, width and height, with a thumbnail.
- **JSON view:** the whole section as JSON, for bulk edits.
- **Saving:** a sticky save bar while there are changes; Ctrl/⌘ S saves; discard. Save runs the
  same validation as the server first, and every problem shows next to its field (cards with
  problems open and are marked).
- **Status:** each section shows whether it is still on the default or customised (with when);
  "Reset to default" drops the saved copy.
- **Defaults vs saved:** once a section is saved from the dashboard, the saved copy wins over
  `site-data.ts`. Editing the default in code then changes nothing on the site until the section
  is reset.
- **Logos and skill icons** are pick-lists of the existing keys. A new organisation logo still
  needs its file and a re-measure (see Logos), and a new skill icon needs a `SKILL_ICON` entry.

**Adding a field:** add it to the type and default in `site-data.ts`, to the section in
`content-schema.ts`, and use it in the component.

## Servers (globe, status list, scroll-driven stage)

Purpose: shows where the maintainer's servers are, which one is serving this page, and each one's
status. Lives on the Setup page (`/setup#servers`), between Development and Gaming.

| File | Role |
| --- | --- |
| `src/components/showcase/globe-section.tsx` | Server Component: the shared rule and `$ ls servers/` header, then `ServersStage` with the servers and the current server id from `lib/servers.ts`. |
| `src/components/showcase/servers-stage.tsx` | Client: the scroll-driven stage (below), the "Connected via" block, three headline numbers (countries, mirrors, operational) and one row per server (code, city, country, coordinates, status, a Connected or Mirror tag). Hovering / focusing a row turns the globe to it; tapping pins that focus. |
| `src/components/showcase/matrix-globe.tsx` | Client, Canvas 2D renderer (no three.js). Style reference: cloudflare.com "Region: Earth", monochrome. Takes `nodes`, `currentId` and a `control` ref (`progress`, `focusId`). |
| `src/lib/servers.ts` | Server-only: `getServers()` = `SERVER_NODES` plus a status each, and `getCurrentServerId()`. |
| `src/lib/site-data.ts` → `SERVER_NODES` | `id`, `code` (SIN …), `name`, `country`, `lat`, `lon`, `label` quadrant, `mirror?`. |
| `src/lib/land-mask.ts` | Generated 0.5° land/ocean bitmap (Natural Earth 50m); regenerate with `scripts/gen-land-mask.mjs`, never edit by hand. |

**Scroll-driven stage** (Apple-style: one `progress` number, 0 → 1, mapped through easing curves,
so it plays backwards when you scroll up). Breakpoints are the `stage` custom variant in
`globals.css` and `STAGE_QUERY` in `servers-stage.tsx`; keep them in step.
- **Large windows** (≥ 64rem wide, ≥ 40rem tall, motion allowed): a 36rem stage is pinned in the middle
  of the viewport inside a track 130svh longer (no empty band before it pins). The globe grows in
  from 85 % and fades from 30 % while it spins in from 110° away onto the current server; then it
  slides left, the current server lights up, and the summary, numbers and rows slide in one by one.
- **Phones, tablets, short windows:** no pin. The globe's spin-in and growth follow its own position in
  the viewport, and each block below fades up as it is reached. Globe above, list below.
- **Reduced motion:** final state, nothing tied to the scroll.

**Globe design:**
- **Glass ball:** a translucent sphere; the far side's land shows through as bigger, fainter dots.
  A soft ground-shadow ellipse sits under it.
- **Dots:** land only (no ocean, no graticule, no borders), dense small dots on a Fibonacci lattice,
  more opaque towards the rim.
- **Nodes:** white badges with a dark border and a pulse. The current server is inked in, pulses twice,
  and its pill cross-fades to an inverted "Name · connected".
- **Theme and labels:** light and dark palettes, read from `<html class="dark">` every frame. Pills
  stay inside the canvas.
- **No idle rotation:** it never turns on its own (it would compete with the text for attention).
  It only moves with the scroll, on hover / focus of a row, or by dragging. After a drag it eases
  back to the focused node.

**Interfaces for later:**
- **Status API:** `getServerStatuses()` in `lib/servers.ts` returns `"operational"` for every node
  for now. Fetch the real API there (cache like `uptime.ts`) and render the section at request time
  (`connection()` inside `<Suspense>`); the UI needs no change. Statuses: operational / degraded /
  down / unknown.
- **Current server:** each deployment can set `SERVER_ID` (a node id); otherwise the first
  `mirror: true` node is used (today only Singapore, SIN). To add a mirror, set `mirror: true` on its
  node and `SERVER_ID` on that deployment.

Server-only values must not be imported from the `"use client"` files into Server Components —
keep shared data in `site-data.ts`.

### Planned: links between server nodes (not implemented yet)

Nodes will later be connected by line segments (e.g. replication / network topology). Prepared for:
- Every node has a stable `id`; links should be declared in `site-data.ts` as
  `SERVER_LINKS: { from: ServerNode["id"]; to: ServerNode["id"] }[]`.
- Render links as **great-circle arcs**: slerp between the two node unit vectors, lift the midpoint
  slightly above the surface (scale by ~1.05–1.15 depending on distance) so arcs read as 3D, and
  hide/fade segments whose rotated `z <= 0` (back side of the globe).
- Insert drawing at the `[Future] SERVER_LINKS` comment in `matrix-globe.tsx` — after the near-side
  land dots, before node markers and labels — using the active palette (optionally an animated dash).

## Environment variables

- Template: `.env.example` (committed). Copy to `.env` / `.env.local` for real values — these are git-ignored.
- Only variables prefixed `NEXT_PUBLIC_` reach the browser; never put secrets in them.
- When adding a variable, add it to `.env.example` and document it here.

| Variable | Used by | Purpose |
| --- | --- | --- |
| `PORT` | docker compose | Host port mapped to container port 3000 |
| `ADMIN_PASSWORD` | `/api/admin/login` | Admin password (typed after `admin@` over the hero name). Server-only. |
| `ADMIN_SESSION_SECRET` | `admin-auth.ts` | At least 32 random characters; signs the admin session cookie. Changing it logs everyone out. |
| `ANTHROPIC_API_KEY` | `npm run translate` only | Claude API key for post translation (local shell, not the container). |
| `UPTIMEROBOT_API_KEY` | `src/lib/uptime.ts` | UptimeRobot **read-only** Main API key for the project cards' status lights. Server-only; kept in the local `.env` and set by hand on the deployment, never committed. Unset → the lights are hidden. |
| `SERVER_ID` | `src/lib/servers.ts` | Optional: which `SERVER_NODES` id this deployment is (the "connected" server). Unset → the first `mirror: true` node. |
| `AVAILABILITY_DATA_DIR` | `availability.ts` | Folder for `availability.json` (default `./data`; `/app/data` in Docker). |

## Git conventions

- Commit as the local git user. **Do not add AI attribution** (no `Co-Authored-By: Claude`, no "Generated with …" lines) to commits or PRs.
- Small, focused commits with imperative messages (e.g. `Add login form`).
- **Commit as you go:** commit each meaningful step or feature as soon as it works (and is checked),
  rather than holding everything back until the whole task is done. Each commit should stand on its
  own: one idea, a message that says what changed, nothing half-finished.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
