import { useEffect, useRef, type ReactNode } from 'react';
import { prefersReducedMotion } from '../../hooks/useReducedMotion';
import './LoopCarousel.css';

interface LoopCarouselProps<T> {
  items: T[];
  render: (item: T, index: number) => ReactNode;
  /** Accessible name of the carousel. */
  label: string;
  className?: string;
  /** Drift speed, px per second (left to right). */
  speed?: number;
}

/**
 * A row of cards that drifts slowly from left to right and loops without a seam (the cards are
 * rendered twice; the copy is inert and hidden from assistive tech).
 *
 * It can be swiped or dragged, with momentum, and a drag never counts as a click on a card.
 * The drift pauses while the row is dragged sideways, hovered or has keyboard focus (a focused
 * card is brought into view), and picks up again shortly after; a vertical page scroll that
 * starts on the row does not pause it. It only moves while on screen, and with
 * reduced motion it does not drift at all (swiping still works).
 */
export function LoopCarousel<T>({ items, render, label, className = '', speed = 40 }: LoopCarouselProps<T>) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const clonesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const clones = clonesRef.current;
    if (!viewport || !track || !clones) return;
    clones.inert = true;

    const drift = prefersReducedMotion() ? 0 : speed;
    let period = 0; // width of one set of cards, gap included
    let inset = 0; // the viewport's side padding: the track starts there
    // Track offset. Kept in (-inset - period, -inset], so cards always reach both edges of the
    // full-bleed row and the visible run of cards is the same whichever set it comes from.
    let x = 0;
    let vel = 0; // current speed, px/s
    let visible = false;
    let held = false; // finger / mouse down
    let hovered = false;
    let focused = false;
    let resumeAt = 0;
    let raf = 0;
    let last = performance.now();

    const wrap = () => {
      if (period <= 0) return;
      while (x > -inset) x -= period;
      while (x <= -inset - period) x += period;
    };
    const apply = () => {
      track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    };
    const measure = () => {
      const first = track.firstElementChild as HTMLElement | null;
      const clone = clones.firstElementChild as HTMLElement | null;
      if (!first || !clone) return;
      period = clone.offsetLeft - first.offsetLeft;
      inset = parseFloat(getComputedStyle(viewport).paddingLeft) || 0;
      // x starts at 0, which wraps to the copy of the first card lined up with the page's
      // content edge.
      wrap();
      apply();
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      // Only a sideways drag stops the drift: a vertical page scroll or a tap that starts on the
      // row leaves it moving.
      if (!visible || document.hidden || (held && moved)) return;
      const target = hovered || focused || now < resumeAt ? 0 : drift;
      vel += (target - vel) * (1 - Math.exp(-dt * 2.5)); // fling decays, drift eases in
      if (Math.abs(vel) < 0.01) return;
      x += vel * dt;
      wrap();
      apply();
    };

    // ---- Drag / swipe -------------------------------------------------------------------------
    let startX = 0;
    let startY = 0;
    let startOffset = 0;
    let lastX = 0;
    let lastT = 0;
    let moved = false;
    let pointerId = -1;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      held = true;
      moved = false;
      pointerId = e.pointerId;
      startX = lastX = e.clientX;
      startY = e.clientY;
      startOffset = x;
      lastT = performance.now();
    };
    const onMove = (e: PointerEvent) => {
      if (!held || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      if (!moved) {
        if (Math.abs(dx) < 6) return;
        if (Math.abs(e.clientY - startY) > Math.abs(dx)) return; // a vertical scroll
        moved = true;
        viewport.setPointerCapture(e.pointerId);
        viewport.classList.add('is-dragging');
        startOffset = x; // the drift may have moved the row since the finger went down
        startX = lastX = e.clientX;
        vel = 0;
      }
      const now = performance.now();
      const step = Math.max(now - lastT, 1) / 1000;
      vel = vel * 0.6 + ((e.clientX - lastX) / step) * 0.4;
      lastX = e.clientX;
      lastT = now;
      x = startOffset + dx;
      // Re-base when the offset wraps, so the drag stays under the finger.
      const before = x;
      wrap();
      if (x !== before) {
        startOffset += x - before;
      }
      apply();
    };
    const onUp = (e: PointerEvent) => {
      if (!held || e.pointerId !== pointerId) return;
      held = false;
      viewport.classList.remove('is-dragging');
      if (!moved) return; // a tap, or the browser took the gesture for a page scroll
      vel = Math.max(-2500, Math.min(2500, vel)); // fling, then the drift eases back in
      resumeAt = performance.now() + 1500;
    };
    // A drag ends with a click on whatever is under the pointer: swallow it.
    const onClick = (e: MouseEvent) => {
      if (!moved) return;
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    };
    const onDragStart = (e: DragEvent) => e.preventDefault();

    // ---- Hover / focus pause ------------------------------------------------------------------
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') hovered = true;
    };
    const onLeave = () => {
      hovered = false;
    };
    const onFocusIn = (e: FocusEvent) => {
      focused = true;
      const card = (e.target as HTMLElement).closest('.loop__item') as HTMLElement | null;
      if (!card) return;
      // Bring the focused card into view.
      const vr = viewport.getBoundingClientRect();
      const cr = card.getBoundingClientRect();
      if (cr.left < vr.left + inset || cr.right > vr.right) {
        x += vr.left + inset - cr.left; // no wrap here: it could swap in the inert copy
        apply();
      }
    };
    const onFocusOut = () => {
      focused = false;
      resumeAt = performance.now() + 1500;
    };

    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    io.observe(viewport);
    // Cards change size as their images load: keep the loop length exact.
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    measure();

    viewport.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    viewport.addEventListener('click', onClick, true);
    viewport.addEventListener('dragstart', onDragStart);
    viewport.addEventListener('pointerenter', onEnter);
    viewport.addEventListener('pointerleave', onLeave);
    viewport.addEventListener('focusin', onFocusIn);
    viewport.addEventListener('focusout', onFocusOut);
    raf = requestAnimationFrame((t) => {
      last = t;
      frame(t);
    });

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      viewport.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      viewport.removeEventListener('click', onClick, true);
      viewport.removeEventListener('dragstart', onDragStart);
      viewport.removeEventListener('pointerenter', onEnter);
      viewport.removeEventListener('pointerleave', onLeave);
      viewport.removeEventListener('focusin', onFocusIn);
      viewport.removeEventListener('focusout', onFocusOut);
    };
  }, [items, speed]);

  return (
    <div ref={viewportRef} className={`loop ${className}`} role="region" aria-roledescription="carousel" aria-label={label}>
      <div ref={trackRef} className="loop__track">
        {items.map((item, i) => (
          <div className="loop__item" key={i}>
            {render(item, i)}
          </div>
        ))}
        {/* The copy that makes the loop seamless. */}
        <div ref={clonesRef} className="loop__clones" aria-hidden>
          {items.map((item, i) => (
            <div className="loop__item" key={i}>
              {render(item, i)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
