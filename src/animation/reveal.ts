import { useLayoutEffect, type RefObject } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

/**
 * Declarative scroll reveals for a section. Mark elements with:
 *   data-split            → words rise out of a mask (use <RevealText />)
 *   data-reveal="fade"    → soft fade + lift
 *   data-reveal="wipe"    → chrome-edged clip-path wipe (needs .chrome-wipe + .chrome-wipe__edge child)
 *   data-reveal="scale"   → gentle scale-in from a mask
 *   data-reveal="stagger" → direct children fade up one after another
 *   data-parallax="0.1"   → subtle depth parallax (fraction of travel)
 * Reveals start as soon as an element enters the screen and finish quickly, so content is in
 * place while it is being read, not after it has scrolled past.
 * Nothing is hidden when the user prefers reduced motion.
 */
export function useSectionReveal(scope: RefObject<HTMLElement>) {
  useLayoutEffect(() => {
    const root = scope.current;
    if (!root || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const trigger = (el: Element, start = 'top 94%') => ({ trigger: el, start, once: true });

      root.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
        gsap.from(el.querySelectorAll('.w > span'), {
          yPercent: 115,
          rotate: 2,
          duration: 0.8,
          ease: 'expo.out',
          stagger: 0.025,
          scrollTrigger: trigger(el, 'top 96%'),
        });
      });

      root.querySelectorAll<HTMLElement>('[data-reveal="fade"]').forEach((el) => {
        gsap.from(el, { autoAlpha: 0, y: 28, duration: 0.7, ease: 'power3.out', scrollTrigger: trigger(el) });
      });

      root.querySelectorAll<HTMLElement>('[data-reveal="stagger"]').forEach((el) => {
        gsap.from(el.children, {
          autoAlpha: 0,
          y: 26,
          duration: 0.65,
          ease: 'power3.out',
          stagger: 0.05,
          scrollTrigger: trigger(el),
        });
      });

      root.querySelectorAll<HTMLElement>('[data-reveal="wipe"]').forEach((el) => {
        const edge = el.querySelector('.chrome-wipe__edge');
        const tl = gsap.timeline({ scrollTrigger: trigger(el, 'top 97%') });
        tl.fromTo(
          el,
          { clipPath: 'inset(0% 100% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.85, ease: 'power3.out' },
        );
        if (edge) {
          tl.fromTo(
            edge,
            { left: '0%', autoAlpha: 1 },
            { left: '100%', duration: 0.85, ease: 'power3.out' },
            0,
          ).to(edge, { autoAlpha: 0, duration: 0.3 }, '>-0.15');
        }
      });

      root.querySelectorAll<HTMLElement>('[data-reveal="scale"]').forEach((el) => {
        gsap.from(el, {
          clipPath: 'inset(12% 12% 12% 12% round 28px)',
          scale: 0.94,
          duration: 0.9,
          ease: 'expo.out',
          scrollTrigger: trigger(el),
        });
      });

      if (window.matchMedia('(min-width: 900px)').matches) {
        root.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
          const amt = parseFloat(el.dataset.parallax || '0.1');
          gsap.fromTo(
            el,
            { yPercent: amt * 100 },
            {
              yPercent: -amt * 100,
              ease: 'none',
              scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
            },
          );
        });
      }
    }, root);

    return () => ctx.revert();
  }, [scope]);
}

/** Formats a number compactly: 1570000 → "1.57M", 21900 → "21.9K". */
export function formatCompact(n: number, digits = 2): string {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(digits)}M`;
  if (n >= 1_000) return `${+(n / 1_000).toFixed(1)}K`;
  return `${n}`;
}
