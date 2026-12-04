import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

interface CountUpProps {
  value: number;
  /** Format the animated number for display. */
  format?: (n: number) => string;
  prefix?: string;
  suffix?: string;
  className?: string;
}

/** Number that counts up once when it enters the viewport. Final value is always in the markup. */
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString('en-US'), prefix = '', suffix = '', className }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const obj = { n: 0 };
    el.textContent = prefix + format(0) + suffix;
    const tween = gsap.to(obj, {
      n: value,
      duration: 2.2,
      ease: 'expo.out',
      onUpdate: () => {
        el.textContent = prefix + format(obj.n) + suffix;
      },
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
    return () => {
      tween.kill();
      el.textContent = prefix + format(value) + suffix;
    };
  }, [value, format, prefix, suffix]);

  return (
    <span ref={ref} className={className}>
      {prefix + format(value) + suffix}
    </span>
  );
}
