import { useRef } from 'react';
import { useLiquidImage, type LiquidImageOptions } from '../hooks/useLiquidImage';

/**
 * One liquid chrome piece of the hero, cut from the design frame (public/media/chrome-*.webp).
 *
 * It is drawn through the same liquid shader as the wordmark (useLiquidImage): a slow
 * thick-liquid flow that never stops, a light glint sweeping across now and then, and on hover
 * a bulge with rings rippling out from the cursor. Until WebGL is ready (or without it, or with
 * reduced motion) the plain image shows, so the hero looks complete from the first frame.
 */
export function ChromePiece({
  src,
  className,
  liquid,
}: {
  src: string;
  className: string;
  liquid?: LiquidImageOptions;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  useLiquidImage(imgRef, glRef, liquid);
  return (
    <span className={`hero-chrome ${className}`} aria-hidden>
      <img ref={imgRef} className="hero-chrome__img" src={src} alt="" decoding="async" draggable={false} />
      <canvas ref={glRef} className="hero-chrome__img" style={{ display: 'none' }} />
    </span>
  );
}
