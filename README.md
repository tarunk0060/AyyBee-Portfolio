# AyyBee — Portfolio

Portfolio site for **Abhishek Choudhary (AyyBee)**, independent video editor.
React + Vite + TypeScript, with a liquid-chrome hero (WebGL shader effects), GSAP + ScrollTrigger transitions and Lenis smooth scrolling.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build → dist/
npm run preview    # serve the production build locally
```

Requires Node 18+ (tested on Node 22).

## Editing content (no animation code needed)

Everything lives in `src/config/`:

| File | What it controls |
| --- | --- |
| `site.ts` | Brand, taglines, Calendly link, email, socials, legal links, nav, **hero copy** (`hero`), **VSL video** (`vsl`), **portrait** (`portrait`) |
| `clients.ts` | "Trusted by" list. `audience` is the client's own channel size (labelled as such, never as a result). Optional `image` per client (shown greyscale → colour on hover). |
| `projects.ts` | Content wins + Selected work: links, titles, thumbnails, snapshots, optional `previewSrc` (hover-to-play MP4) and `metrics` (verified numbers only). |
| `content.ts` | Services, process stages, About copy, testimonials. |

Common tasks:

- **Add the video sales letter:** put `vsl.mp4` (and an optional poster) in `public/media/`, then set `vsl.src = '/media/vsl.mp4'` in `site.ts` — or set `vsl.youtubeId`.
- **Add a portrait:** drop `public/media/portrait.jpg` and set `portrait = '/media/portrait.jpg'`.
- **Add results:** in `projects.ts`, e.g. `metrics: [{ value: 1200000, label: 'views', suffix: '+' }]`. They render with a count-up animation.
- **Add testimonials:** add entries to `testimonials` in `content.ts`. The section is hidden while the list is empty.
- **Hero text:** edit `hero` in `site.ts` (labels, role line, intro, button labels and links).

## Where the content came from

All facts were taken from the existing portfolio (frostlinecinematics.carrd.co): client list and audience sizes, content-win links and snapshot images, socials, email, Calendly and legal pages. Video titles/channels come from YouTube's public oEmbed data for those same links. No testimonials, statistics or results were invented. The "3.1M+" figure is the sum of the listed client audiences, rounded down, and is labelled as client audience size.

Placeholders (clearly labelled): VSL video, portrait, the two Instagram reel titles, and client avatars (monogram discs until images are added).

## The liquid chrome hero

The chrome shapes are cut from the hero design frame (1672 × 941) and live in `public/media/`:
`chrome-ribbon.webp` (wraps the wordmark), `chrome-drip.webp` (falls from the top edge) and
`chrome-wave.webp` (the wave over the rock). Their dark areas are see-through, so they sit on
the black page exactly as in the design.

- `src/components/HeroChrome.tsx` — one chrome piece: the image, drawn through the liquid shader.
- `src/hooks/useLiquidImage.ts` — the shader: slow liquid flow, sweeping light glints, and a
  bulge with ripples under the cursor. Light only lands on the bright metal. Two options make
  the hero pieces move enough to notice at a glance: `flow` (the whole shape sways in long,
  smooth swells; the image edges stay still, since the pieces carry on past the frame) and
  `swim` (reflections glide inside the metal and a light circles it). Set per piece in
  `Hero.tsx` and `HeroContent.tsx`. A third option, `still`, takes a mask image (white = may
  move, black = stays still): the rock in the wave image is held perfectly still this way
  (`public/media/chrome-wave-still.png`, no flow, glint or hover bulge on it). If the wave image
  changes, that mask must be remade to match.
- `src/components/OrbitFlake.tsx` — the chrome snowflake, a six-spoke star
  (`public/media/snowflake-chrome.webp`; its size is `FLAKE_SIZE` in `src/lib/orbit.ts`).
  It pops in where the ring closes, then rides the orbit around the wordmark like a moon,
  passing behind the letters on the far half of the ring and in front of them on the near half.
  Once the page scrolls past the hero, it swoops up to the ring in front of "AVAILABLE FOR
  PROJECTS" in the nav (next to the menu button on phones), turning ice blue on the way
  (`snowflake-ice.webp`, the same shape recoloured), and stays there. Scrolling back to the top
  flies it back to its orbit. Timings are the constants at the top of the file; the orbit's
  shape is in `src/lib/orbit.ts`.
- `src/components/Hero.css` — placement. The drip and wave are pinned to the frame edges and
  scaled by the frame height; the ribbon is placed in the wordmark's box, so it keeps its place
  around the letters on any screen.

The intro hands over to the hero without a cut (`src/components/Loader.tsx`, `src/lib/intro.ts`):
as the wordmark starts its flight, the loader's black backdrop dissolves and the hero assembles
around it. The drip slides down, the wave rises in from the corner and the ribbon unfurls. On
landing, the hero's own wordmark appears under the flying copy, which fades out. The role, intro
text and buttons then rise out of a soft blur one after another, the corner labels and nav drop
in, and the orbit draws. Heavy work (ScrollTrigger re-measuring, the travelling object's shader,
the full-screen grain) waits until this entrance has played (`whenIntroSettled`).

Performance and fallbacks:

- The plain images show from the first frame; the WebGL effect replaces them once the intro
  wordmark holds still, so it never stutters the intro.
- Without WebGL, or with `prefers-reduced-motion`, the plain images stay (no motion).
- Each effect pauses while it is off screen or the tab is hidden.

## The impact reel

The edit reel from the original portfolio's "Designed to make an impact" section, as a
full-width background video right after the process (`src/components/ImpactReel.tsx`). The
video is `public/media/impact-reel.mp4` (re-encoded to 720p, no audio, about 7.7 MB) with
`impact-reel-poster.jpg` as its first frame. It loads and plays only while on screen, has a
pause button, and does not start by itself with `prefers-reduced-motion`. On phones (≤760px)
the whole 16:9 video is shown full width with the copy below it, instead of a cropped
full-height frame.

## Mobile carousels

Below 900px wide, the Content wins cards and the Selected work shorts and reels become rows that
drift slowly from left to right in a seamless loop (`src/components/ui/LoopCarousel.tsx`), so
they take about one screen instead of several. They can be swiped (with momentum), pause while
held, hovered or focused, and do not drift with `prefers-reduced-motion`. Wider screens keep the
editorial grids. The breakpoint is `CAROUSEL_QUERY` in `src/hooks/useMediaQuery.ts`.

## The travelling chrome object

From the second section to the end, a small chrome object follows the page and becomes a new
shape in each section (`src/components/ScrollMorph.tsx`, shaders in `src/lib/morphShader.ts`).
It is ray-marched from distance functions in a single small WebGL canvas, with no 3D library.

- Shapes and where they rest are listed in `SEQUENCE` in `ScrollMorph.tsx`, by section id;
  sections missing from the page are skipped, and tall sections can have two stops.
- It morphs as a section boundary passes the middle of the screen, shrinking as it crosses
  between the left and right edges, and turns half a revolution per section. It also flows
  slowly, jiggles on fast scrolling and leans toward the cursor.
- It starts after the intro, never takes pointer events, only changes on scroll with
  `prefers-reduced-motion`, and does not appear without WebGL.

## The About portrait aura

The About photo is drawn through a WebGL shader (`src/hooks/useAuraPortrait.ts`, shader in
`src/lib/auraShader.ts`): black flames with ember-orange edges lick up off the figure, sparks
drift upward, the air shimmers with heat, a thin orange rim light traces the coat, the hem stirs
in the wind and the sunglasses glint. The aura climbs from his feet the first time the photo
comes into view. It breathes, and surges on its own every few seconds. Hovering the photo (or
tapping it on a phone) makes it flare; the cursor adds a touch of parallax.

It uses a mask made from the photo, `public/media/about-portrait-aura.png` (half size;
R = the figure, G = a soft halo, B = the figure smeared upward, where flames rise). If the
portrait is replaced, the mask must be remade to match, or the aura will not line up.
Nothing loads until the photo is near the screen, it pauses off screen, and with reduced motion
or without WebGL the plain photo shows.

## Deployment

The build output is a static site in `dist/`.

- **Vercel:** import the repo → framework "Vite" → build `npm run build`, output `dist`.
- **Netlify:** build command `npm run build`, publish directory `dist`.
- **Cloudflare Pages:** build `npm run build`, output `dist`.
- **Any static host:** upload the contents of `dist/`.

No backend or environment variables are needed.

## Project structure

```
src/
  animation/reveal.ts        scroll reveals, parallax, chrome wipe, number formatting
  components/                Navigation, Hero, HeroContent, HeroChrome, GrainOverlay, VideoIntroduction,
                             EditingProcess, ImpactReel, TrustedBy, ContentWins, SelectedWork,
                             Expertise, About, Testimonials, ContactCTA, Footer, ScrollMorph
  components/ui/             MagneticButton, RevealText, CountUp, ChromeBlob, VideoModal, Eyebrow, LoopCarousel
  config/                    all editable content
  hooks/                     Lenis, reduced motion, liquid image shader, portrait aura
  lib/                       intro hand-off, ray-marching shaders for ScrollMorph, aura shader
  styles/base.css            design tokens & shared styles
```
# AyyBee-Portfolio
