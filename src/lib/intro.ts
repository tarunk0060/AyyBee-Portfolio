/**
 * Intro hand-off, in three steps:
 *  1. While the intro loader (components/Loader.tsx) plays, <html> has `intro-active` and GPU
 *     work waits, so AYY and BEE slide in and merge smoothly.
 *  2. Once the merged wordmark is holding still, the loader fires `ayybee:hero-prepare`. The hero
 *     then starts its liquid chrome effects (WebGL contexts and shaders, see useLiquidImage). Any
 *     short main-thread pause this causes lands on a still frame, where it cannot be seen. When
 *     the chrome images are decoded, the hero fires `ayybee:hero-ready`.
 *  3. The loader then flies the wordmark into place and fires `ayybee:intro-done`, so the page
 *     is revealed with the chrome already moving.
 */
export const INTRO_DONE_EVENT = 'ayybee:intro-done';
export const HERO_PREPARE_EVENT = 'ayybee:hero-prepare';
export const HERO_READY_EVENT = 'ayybee:hero-ready';

export const isIntroActive = () =>
  typeof document !== 'undefined' && document.documentElement.classList.contains('intro-active');

let prepared = false;
let heroReady = false;

const when = (done: () => boolean, event: string): Promise<void> =>
  done()
    ? Promise.resolve()
    : new Promise((resolve) => window.addEventListener(event, () => resolve(), { once: true }));

export const whenIntroDone = () => when(() => !isIntroActive(), INTRO_DONE_EVENT);

/** Resolves once heavy hero setup may start (immediately when there is no intro). */
export const whenHeroPrepare = () => when(() => prepared || !isIntroActive(), HERO_PREPARE_EVENT);

/** Called by the loader when the merged wordmark is holding still. */
export function signalHeroPrepare() {
  if (prepared) return;
  prepared = true;
  window.dispatchEvent(new Event(HERO_PREPARE_EVENT));
}

/** Called by the hero when its live chrome (or its still fallback) is on screen. */
export function signalHeroReady() {
  if (heroReady) return;
  heroReady = true;
  window.dispatchEvent(new Event(HERO_READY_EVENT));
}

export const whenHeroReady = () => when(() => heroReady, HERO_READY_EVENT);
