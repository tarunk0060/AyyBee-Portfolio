import { useId } from 'react';

/**
 * Lightweight liquid-metal shape for the lower sections (pure SVG, no WebGL).
 * The outline morphs slowly between three blob states (SMIL) and a striped chrome
 * gradient drifts across it, echoing the 3D hero without its cost.
 */
const SHAPES = [
  'M152,38 C214,30 262,78 258,140 C254,198 214,236 156,246 C96,256 44,222 36,160 C28,96 88,46 152,38 Z',
  'M160,30 C226,40 268,96 252,154 C238,210 190,250 130,240 C70,230 30,184 40,124 C50,66 100,22 160,30 Z',
  'M146,44 C206,26 270,70 262,132 C256,190 222,244 160,250 C100,256 38,214 34,150 C30,90 90,60 146,44 Z',
];

export function ChromeBlob({ className, animated = true }: { className?: string; animated?: boolean }) {
  const id = useId().replace(/:/g, '');
  const values = [...SHAPES, SHAPES[0]].join(';');
  return (
    <svg className={className} viewBox="0 0 300 280" aria-hidden focusable="false">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor="#0a0a0a" />
          <stop offset="0.18" stopColor="#f5f5f5" />
          <stop offset="0.3" stopColor="#5a5a5a" />
          <stop offset="0.44" stopColor="#050505" />
          <stop offset="0.58" stopColor="#dcdcdc" />
          <stop offset="0.66" stopColor="#ffffff" />
          <stop offset="0.8" stopColor="#3b3b3b" />
          <stop offset="0.93" stopColor="#ff8c42" />
          <stop offset="1" stopColor="#ff591f" />
          {animated && (
            <animateTransform
              attributeName="gradientTransform"
              type="rotate"
              values="0 .5 .5;24 .5 .5;-12 .5 .5;0 .5 .5"
              dur="18s"
              repeatCount="indefinite"
            />
          )}
        </linearGradient>
        <radialGradient id={`h${id}`} cx="0.35" cy="0.28" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <filter id={`b${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>
      <path d={SHAPES[0]} fill="#ff591f" opacity="0.35" filter={`url(#b${id})`} transform="translate(10 12)">
        {animated && <animate attributeName="d" dur="16s" repeatCount="indefinite" values={values} />}
      </path>
      <path d={SHAPES[0]} fill={`url(#g${id})`}>
        {animated && <animate attributeName="d" dur="16s" repeatCount="indefinite" values={values} />}
      </path>
      <path d={SHAPES[0]} fill={`url(#h${id})`} opacity="0.5" transform="translate(150 140) scale(0.82) translate(-150 -140)">
        {animated && <animate attributeName="d" dur="16s" repeatCount="indefinite" values={values} />}
      </path>
    </svg>
  );
}
