import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '../hooks/useReducedMotion';
import { signalHeroPrepare, signalIntroLand, whenHeroReady } from '../lib/intro';
import './Loader.css';

/** Safety net: never keep the page hidden longer than this. */
const MAX_WAIT_MS = 6000;
/** Longest the merged wordmark waits for the hero's live chrome before flying in anyway. */
const HERO_WAIT_MS = 3000;
/** Playback speed of AYY and BEE sliding in and merging (1 = as authored). */
const MERGE_SPEED = 1;
/** Playback speed of the flight into the hero. */
const EXIT_SPEED = 2;
/**
 * Layout of the wordmark box (px, from public/media/wordmark*.webp): AYY is its own image, BEE is
 * its own image, and BEE tucks under AYY by a small overlap, as in the original word.
 */
const WORD_W = 2121;
const AYY_W = 1159;
const BEE_W = 1086;
const OVERLAP = 124;
const AYY_STYLE: CSSProperties = { left: '0%', width: `${(AYY_W / WORD_W) * 100}%` };
const BEE_STYLE: CSSProperties = {
  left: `${((AYY_W - OVERLAP) / WORD_W) * 100}%`,
  width: `${(BEE_W / WORD_W) * 100}%`,
};

/**
 * Full-screen intro. "AYY" slides in from the left and "BEE" from the right, they merge into
 * the chrome AYYBEE wordmark with a liquid settle, hold for a beat, then fly into the hero's
 * name slot and hand off to it. Pointer movement tilts the wordmark, and clicks send a ripple.
 * Scroll is locked while it plays. Reduced motion gets a short fade.
 */
export function Loader({ onDone }: { onDone?: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLImageElement>(null);
  const rightRef = useRef<HTMLImageElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const float = floatRef.current;
    const group = groupRef.current;
    const left = leftRef.current;
    const right = rightRef.current;
    if (!root || !float || !group || !left || !right) return;

    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = 'hidden';
    // The hero's liquid WebGL effects wait for this flag to clear, so the intro has the GPU.
    html.classList.add('intro-active');

    const reduced = prefersReducedMotion();
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    let interactive = !reduced;
    // StrictMode runs this effect twice in development: a stale run must never unmount the loader.
    let alive = true;
    let finished = false;
    const finish = () => {
      if (finished || !alive) return;
      finished = true;
      html.style.overflow = prevOverflow;
      html.classList.remove('intro-active', 'intro-landed');
      window.dispatchEvent(new Event('ayybee:intro-done'));
      setGone(true);
      onDone?.();
    };

    const pageLoaded = new Promise<void>((resolve) => {
      if (document.readyState === 'complete') resolve();
      else window.addEventListener('load', () => resolve(), { once: true });
    });

    // ---- Pointer: the wordmark tilts slightly toward the cursor (it never slides) ------
    const qrx = gsap.quickTo(float, 'rotationX', { duration: 0.9, ease: 'power3.out' });
    const qry = gsap.quickTo(float, 'rotationY', { duration: 0.9, ease: 'power3.out' });
    const onMove = (e: PointerEvent) => {
      if (!interactive || coarse) return;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      qry(nx * 16);
      qrx(ny * -12);
    };

    // ---- Click: a ripple ring spreads from the cursor and the wordmark flashes ----------
    const onDown = (e: PointerEvent) => {
      if (!interactive) return;
      const ring = document.createElement('span');
      ring.className = 'loader__ring';
      ring.style.left = `${e.clientX}px`;
      ring.style.top = `${e.clientY}px`;
      root.appendChild(ring);
      gsap.fromTo(
        ring,
        { scale: 0.1, autoAlpha: 0.9 },
        { scale: 2.6, autoAlpha: 0, duration: 1.1, ease: 'expo.out', onComplete: () => ring.remove() },
      );
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerdown', onDown);

    // ---- Intro timeline: halves enter, merge, hold ---------------------------------------
    const intro = gsap.timeline({ paused: true }).timeScale(MERGE_SPEED);
    const w = window.innerWidth;
    if (reduced) {
      intro.fromTo([left, right], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' });
      intro.to({}, { duration: 0.5 });
    } else {
      intro
        .fromTo(
          left,
          { x: -w * 0.75, autoAlpha: 0 },
          { x: 0, autoAlpha: 1, duration: 1.3, ease: 'expo.out' },
          0.05,
        )
        .fromTo(
          right,
          { x: w * 0.75, autoAlpha: 0 },
          { x: 0, autoAlpha: 1, duration: 1.3, ease: 'expo.out' },
          0.05,
        )
        // The halves meet: a quick squash, then a liquid settle.
        .to(group, { scaleX: 1.05, scaleY: 0.96, duration: 0.16, ease: 'power2.out' }, 1.35)
        .to(group, { scaleX: 1, scaleY: 1, duration: 0.7, ease: 'elastic.out(1, 0.45)' }, 1.51)
        // A short hold on the merged mark, then it flies straight to the hero.
        .to({}, { duration: 0.3 });
    }

    // ---- Exit: fly into the hero's name slot and hand off to it --------------------------
    // The hero assembles while the wordmark is in the air (see Hero.css, `.hero.is-in`): the
    // backdrop dissolves during the flight, and on landing the hero's own wordmark appears under
    // the flying one, which then fades out, so the handover has no visible seam.
    const exit = () => {
      if (!alive) return;
      interactive = false;
      root.style.pointerEvents = 'none';
      signalIntroLand();
      const out = gsap.timeline({ onComplete: finish }).timeScale(EXIT_SPEED);
      if (reduced) {
        html.classList.add('intro-landed');
        out.to(root, { autoAlpha: 0, duration: 0.4, ease: 'power2.out' });
        return;
      }
      // The wordmark slot is the img, or the liquid canvas that may have replaced it by now.
      const r = [...document.querySelectorAll<HTMLElement>('.hero-intro__mark')]
        .map((el) => el.getBoundingClientRect())
        .find((b) => b.width > 0);
      const W = window.innerWidth;
      const H = window.innerHeight;
      // The group rests at the viewport centre, so the offset to the slot is direct.
      const tx = r ? r.left + r.width / 2 - W / 2 : 0;
      const ty = r ? r.top + r.height / 2 - H / 2 : 0;
      const ts = r ? r.width / group.offsetWidth : 0.5;
      out
        .to(float, { x: 0, y: 0, rotationX: 0, rotationY: 0, duration: 0.5, ease: 'power2.out' }, 0)
        .to(group, { x: tx, y: ty, scale: ts, rotation: 0, duration: 1.3, ease: 'expo.inOut' }, 0)
        // The black backdrop dissolves while the wordmark travels, revealing the hero around it.
        .to(root, { backgroundColor: 'rgba(5, 5, 5, 0)', duration: 1.2, ease: 'power2.inOut' }, 0.05)
        // Landed: show the hero's wordmark underneath, then fade the flying one out over it.
        .call(() => html.classList.add('intro-landed'), [], 1.3)
        .to(group, { autoAlpha: 0, duration: 0.5, ease: 'power1.inOut' }, 1.3);
    };

    // Decode both halves first so the entrance never stutters on a partly loaded image, then let
    // two frames pass so the page's own mount work is done before the motion starts.
    const decode = (img: HTMLImageElement) => (img.decode ? img.decode().catch(() => undefined) : Promise.resolve());
    const twoFrames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    Promise.all([decode(left), decode(right)]).then(twoFrames).then(() => {
      if (!alive) return;
      // Wait for the timeline itself (not wall-clock), so slow frames never cut the sequence short.
      const introEnd = new Promise<void>((r) => intro.eventCallback('onComplete', () => r()));
      intro.play();
      const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
      Promise.race([Promise.all([pageLoaded, introEnd]), wait(MAX_WAIT_MS)])
        .then(() => {
          if (!alive) return;
          // The merged wordmark now holds still while the hero sets up its liquid WebGL effects
          // behind the loader; a light sweep (pure CSS, so it keeps moving even if the page is
          // busy) plays meanwhile. The page is revealed with the chrome already moving.
          root.classList.add('is-waiting');
          signalHeroPrepare();
          return Promise.race([whenHeroReady(), wait(HERO_WAIT_MS)]);
        })
        .then(() => {
          root.classList.remove('is-waiting');
          exit();
        });
    });

    return () => {
      alive = false;
      intro.kill();
      window.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerdown', onDown);
      html.style.overflow = prevOverflow;
      html.classList.remove('intro-active');
    };
    // The intro runs once per page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (gone) return null;
  return (
    <div ref={rootRef} className="loader" role="status" aria-label="Loading AyyBee">
      <div ref={floatRef} className="loader__float">
        <div ref={groupRef} className="loader__group">
          <img
            ref={leftRef}
            className="loader__half"
            style={AYY_STYLE}
            src="/media/wordmark-ayy.webp"
            alt=""
            decoding="async"
            draggable={false}
          />
          <img
            ref={rightRef}
            className="loader__half"
            style={BEE_STYLE}
            src="/media/wordmark-bee.webp"
            alt=""
            decoding="async"
            draggable={false}
          />
          <span className="loader__shine" aria-hidden>
            <span />
          </span>
        </div>
      </div>
    </div>
  );
}
