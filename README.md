# AyyBee — Portfolio

Portfolio site for **Abhishek Chaudhary (AyyBee)**, independent video editor.
React + Vite + TypeScript, with a real-time Three.js / React Three Fiber liquid-chrome hero, GSAP + ScrollTrigger transitions and Lenis smooth scrolling.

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
| `site.ts` | Brand, taglines, Calendly link, email, socials, legal links, nav, **VSL video** (`vsl`), **portrait** (`portrait`) |
| `clients.ts` | "Trusted by" list. `audience` is the client's own channel size (labelled as such, never as a result). Optional `image` per client (shown greyscale → colour on hover). |
| `projects.ts` | Content wins + Selected work: links, titles, thumbnails, snapshots, optional `previewSrc` (hover-to-play MP4) and `metrics` (verified numbers only). |
| `content.ts` | Services, process stages, About copy, testimonials. |

Common tasks:

- **Add the video sales letter:** put `vsl.mp4` (and an optional poster) in `public/media/`, then set `vsl.src = '/media/vsl.mp4'` in `site.ts` — or set `vsl.youtubeId`.
- **Add a portrait:** drop `public/media/portrait.jpg` and set `portrait = '/media/portrait.jpg'`.
- **Add results:** in `projects.ts`, e.g. `metrics: [{ value: 1200000, label: 'views', suffix: '+' }]`. They render with a count-up animation.
- **Add testimonials:** add entries to `testimonials` in `content.ts`. The section is hidden while the list is empty.
- **Hero centre content:** edit `src/components/HeroContent.tsx` (currently returns `null` on purpose).

## Where the content came from

All facts were taken from the existing portfolio (frostlinecinematics.carrd.co): client list and audience sizes, content-win links and snapshot images, socials, email, Calendly and legal pages. Video titles/channels come from YouTube's public oEmbed data for those same links. No testimonials, statistics or results were invented. The "3.1M+" figure is the sum of the listed client audiences, rounded down, and is labelled as client audience size.

Placeholders (clearly labelled): VSL video, portrait, the two Instagram reel titles, and client avatars (monogram discs until images are added).

## The liquid chrome hero

`src/three/`

- `shapes.ts` — sculpture definitions (spline control points + radius profile, authored against the reference frame). Each sculpture is anchored to a viewport corner.
- `chromeGeometry.ts` — swept-tube geometry rebuilt on the CPU each frame (slow morphing, stretching/contraction) with analytic normals, rounded caps and no self-intersection.
- `chromeMaterial.ts` — `MeshPhysicalMaterial` (metalness 1, low roughness, clearcoat) extended with GPU noise ripples + finite-difference normals, cursor swelling and a controlled orange rim.
- `StudioEnvironment.tsx` — procedural studio reflections (softboxes, strips, warm back panels); baked once, then slowly rotated.
- `LiquidChromeScene.tsx` — canvas, bloom (highlights only), ACES tone mapping, MSAA, adaptive DPR.

Performance and fallbacks:

- The 3D bundle is lazy-loaded; the page and the rest of the content never wait for it.
- `public/media/hero-fallback.jpg` (a render of the same scene) shows instantly, then cross-fades to the live canvas.
- Lower-powered devices get lighter geometry and no MSAA. If frame rate stays poor, or WebGL is missing, or Data Saver is on, the static still is used.
- The render loop pauses when the hero is off-screen or the tab is hidden.
- `prefers-reduced-motion`: a single still 3D frame, no smooth scrolling, no reveal animations.
- Testing: `?chrome=high|low|static` forces a tier, `?nofallback` disables the automatic fallback.

To re-render the fallback still after changing the sculptures, screenshot the hero (with the nav hidden) at 1920×1080 and save it over `public/media/hero-fallback.jpg`.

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
  components/                Navigation, Hero, HeroContent, GrainOverlay, VideoIntroduction,
                             TrustedBy, ContentWins, SelectedWork, Expertise, EditingProcess,
                             About, Testimonials, ContactCTA, Footer
  components/ui/             MagneticButton, RevealText, CountUp, ChromeBlob, VideoModal, Eyebrow
  config/                    all editable content
  hooks/                     Lenis, reduced motion, device tier
  three/                     liquid chrome scene
  styles/base.css            design tokens & shared styles
```
# AyyBee-Portfolio
