import { useEffect, useRef } from 'react';
import { FLAKE_SIZE, FLAKE_START_T, onOrbit } from '../lib/orbit';
import { whenIntroLand } from '../lib/intro';
import { prefersReducedMotion } from '../hooks/useReducedMotion';
import './OrbitFlake.css';

/*
 * The chrome snowflake.
 *
 * On the hero it rides the thin orbit around the wordmark, like a moon: it passes behind the
 * letters on the far half of the ring and in front of them on the near half, growing a little
 * as it comes closer. Once the page scrolls past the hero, it swoops up to the ring in front of
 * "AVAILABLE FOR PROJECTS" in the nav (next to the menu button on phones), turning ice blue on
 * the way, and stays there for the rest of the page. Scrolling back to the top sends it back to
 * its orbit.
 *
 * Two pieces: <OrbitFlakeCopy> draws it inside the hero's orbit SVGs (one copy behind the
 * letters, one in front), and <OrbitFlakeTraveller> drives everything and draws the fixed copy
 * that flies to the nav and docks there.
 */

const CHROME = '/media/snowflake-chrome.webp';
const ICE = '/media/snowflake-ice.webp';
const HALF = FLAKE_SIZE / 2;

/** Seconds per trip around the ring (it moves like a moon on a tilted circular orbit). */
const LAP_S = 18;
/** Its own slow turn, degrees per second. */
const SPIN = 360 / 26;
/** Length of the flight between the orbit and the nav. */
const FLIGHT_S = 1.5;
/** After the intro lands: the ring draws, the snowflake pops in (Hero.css), then it sets off. */
const SET_OFF_S = 3.8;
/** Scrolled this far (in viewport heights) it docks; back above the second value it returns. */
const DOCK_AT = 0.35;
const UNDOCK_AT = 0.2;

/** One copy of the snowflake in the hero's orbit SVGs (`back` behind the letters, `front` in front). */
export function OrbitFlakeCopy({ layer }: { layer: 'back' | 'front' }) {
  const p = onOrbit(FLAKE_START_T);
  const onThisHalf = (Math.sin(FLAKE_START_T) > 0) === (layer === 'front');
  const glow = `orbit-flake-glow-${layer}`;
  return (
    <>
      <defs>
        {/* A soft halo drawn as a gradient (Safari ignores a CSS blur on SVG shapes). */}
        <radialGradient id={glow}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.26" />
          <stop offset="0.45" stopColor="#dfe8ff" stopOpacity="0.09" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g
        className={`orbit-flake orbit-flake--${layer}`}
        data-orbit-flake={layer}
        transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
        style={{ visibility: onThisHalf ? 'visible' : 'hidden' }}
      >
        <g className="hero-star-size">
          <g className="hero-star">
            <circle r={HALF} fill={`url(#${glow})`} />
            <g className="orbit-flake__spin">
              <image href={CHROME} x={-HALF} y={-HALF} width={FLAKE_SIZE} height={FLAKE_SIZE} />
            </g>
            <path
              className="hero-flake__glint"
              d="M0 -34 C1.7 -6.8 6.8 -1.7 22 0 C6.8 1.7 1.7 6.8 0 34 C-1.7 6.8 -6.8 1.7 -22 0 C-6.8 -1.7 -1.7 -6.8 0 -34 Z"
            />
          </g>
        </g>
      </g>
    </>
  );
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** Where the snowflake docks: the ring in front of "AVAILABLE FOR PROJECTS", or by the menu button. */
function dockPoint() {
  const dot = document.querySelector<HTMLElement>('.nav__status-dot');
  if (dot && dot.getClientRects().length) {
    const r = dot.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: 22 };
  }
  const toggle = document.querySelector<HTMLElement>('.nav__toggle');
  if (toggle && toggle.getClientRects().length) {
    const r = toggle.getBoundingClientRect();
    return { x: r.left - 22, y: r.top + r.height / 2, size: 20 };
  }
  return { x: window.innerWidth - 40, y: 40, size: 20 };
}

/** Drives the snowflake (orbit, flight, dock) and draws the copy that flies to the nav. */
export function OrbitFlakeTraveller() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const back = document.querySelector<SVGGElement>('[data-orbit-flake="back"]');
    const front = document.querySelector<SVGGElement>('[data-orbit-flake="front"]');
    const svg = front?.ownerSVGElement;
    if (!el || !back || !front || !svg) return;

    const copies = [back, front];
    const spins = copies.map((c) => c.querySelector<SVGGElement>('.orbit-flake__spin'));
    const sizer = front.querySelector<SVGGElement>('.hero-star-size');
    const html = document.documentElement;
    const reduced = prefersReducedMotion();

    // The hero copy's extra size on phones (Hero.css scales .hero-star-size there).
    let sizeScale = 1;
    const measure = () => {
      const tr = sizer ? getComputedStyle(sizer).transform : 'none';
      sizeScale = tr && tr !== 'none' ? new DOMMatrix(tr).a : 1;
    };
    measure();
    window.addEventListener('resize', measure);

    let raf = 0;
    let last = performance.now();
    let time = 0;
    let landAt = -1;
    void whenIntroLand().then(() => (landAt = time));

    let t = FLAKE_START_T; // angle around the ring
    let speed = 0; // rad/s, eases up once it sets off
    let spin = 0;
    // 0 = on the orbit, 1 = docked in the nav; eased into `f` for the flight.
    let p = window.scrollY > window.innerHeight * DOCK_AT ? 1 : 0;
    let target = p;
    let shown: SVGGElement | null | undefined;
    let travelling: boolean | undefined;
    let dockedClass = false;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      time += dt;

      if (!reduced) {
        if (landAt >= 0 && time > landAt + SET_OFF_S) speed += ((2 * Math.PI) / LAP_S - speed) * (1 - Math.exp(-dt * 0.7));
        t += speed * dt;
        spin = (spin + SPIN * dt) % 360;
      }
      const breathe = reduced ? 1 : 1 + 0.035 * Math.sin((time * 2 * Math.PI) / 4.8);

      // Dock once the page has scrolled past the hero; return when it comes back to the top.
      const y = window.scrollY;
      const vh = window.innerHeight;
      if (target === 0 && y > vh * DOCK_AT) target = 1;
      else if (target === 1 && y < vh * UNDOCK_AT) target = 0;
      p = reduced ? target : clamp01(p + (Math.sign(target - p) * dt) / FLIGHT_S);
      const f = easeInOut(p);

      // ---- On the orbit (the hero copies) --------------------------------------------------
      const o = onOrbit(t);
      const near = Math.sin(t); // > 0 on the near half of the ring
      const depth = (1 + 0.12 * near) * breathe;
      if (p < 1) {
        const tr = `translate(${o.x.toFixed(2)} ${o.y.toFixed(2)}) scale(${depth.toFixed(4)})`;
        const rot = `rotate(${spin.toFixed(2)})`;
        copies.forEach((c, i) => {
          c.setAttribute('transform', tr);
          spins[i]?.setAttribute('transform', rot);
        });
      }
      // Behind the letters on the far half, in front on the near half. It changes over at the
      // two ends of the ring, which lie clear of the letters, so the switch never shows.
      const want = p === 0 ? (near > 0 ? front : back) : null;
      if (want !== shown) {
        copies.forEach((c) => (c.style.visibility = c === want ? 'visible' : 'hidden'));
        shown = want;
      }
      if (f > 0.85 !== dockedClass) {
        dockedClass = f > 0.85;
        html.classList.toggle('flake-docked', dockedClass);
      }

      // ---- The flying / docked copy ----------------------------------------------------------
      if (p === 0) {
        if (travelling !== false) {
          el.style.visibility = 'hidden';
          travelling = false;
        }
        return;
      }
      if (travelling !== true) {
        el.style.visibility = 'visible';
        travelling = true;
      }
      const d = dockPoint();
      let x = d.x;
      let yy = d.y;
      let size = d.size * breathe;
      if (f < 1) {
        // Where it is on the orbit, on screen (the hero may be scrolling away meanwhile).
        const m = svg.getScreenCTM();
        if (m) {
          const ox = m.a * o.x + m.c * o.y + m.e;
          const oy = m.b * o.x + m.d * o.y + m.f;
          const oSize = FLAKE_SIZE * depth * sizeScale * Math.hypot(m.a, m.b);
          const dx = d.x - ox;
          const dy = d.y - oy;
          const len = Math.hypot(dx, dy) || 1;
          // A gentle swoop to one side of the straight line, both ways.
          const arc = Math.sin(Math.PI * f) * len * 0.14;
          x = ox + dx * f + (-dy / len) * arc;
          yy = oy + dy * f + (dx / len) * arc;
          size = oSize + (size - oSize) * f;
        }
      }
      const scale = size / 100; // the element is 100 px square
      el.style.transform = `translate3d(${(x - 50).toFixed(2)}px, ${(yy - 50).toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotate(${(spin + 360 * f).toFixed(2)}deg)`;
      el.style.setProperty('--ice', smooth(0.25, 0.85, f).toFixed(3));
      // Out of the way while the phone menu is open.
      el.style.opacity = document.querySelector('.nav--open') ? '0' : '1';
    };
    raf = requestAnimationFrame((t0) => {
      last = t0;
      frame(t0);
    });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
      html.classList.remove('flake-docked');
    };
  }, []);

  return (
    <div ref={ref} className="flake-traveller" aria-hidden>
      <img className="flake-traveller__img" src={CHROME} alt="" draggable={false} />
      <img className="flake-traveller__img flake-traveller__img--ice" src={ICE} alt="" draggable={false} />
    </div>
  );
}
