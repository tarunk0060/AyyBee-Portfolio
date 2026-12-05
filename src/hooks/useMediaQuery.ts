import { useEffect, useState } from 'react';

/** Tracks a CSS media query. The first render already has the right value (no flash). */
export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

/** Below this width the card grids become looping carousels (see ui/LoopCarousel). */
export const CAROUSEL_QUERY = '(max-width: 899px)';
