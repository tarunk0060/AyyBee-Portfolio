import { createElement, Fragment } from 'react';

interface RevealTextProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
  className?: string;
  /** Words (exact match, punctuation included) to render with the chrome gradient. */
  chromeWords?: string[];
}

/**
 * Splits text into masked words for the cinematic rise-in (see useSectionReveal).
 * The full sentence stays in the accessibility tree via aria-label.
 */
export function RevealText({ text, as = 'h2', className, chromeWords = [] }: RevealTextProps) {
  const words = text.split(' ');
  return createElement(
    as,
    { className, 'data-split': '', 'aria-label': text },
    words.map((w, i) => (
      <Fragment key={i}>
        <span className="w" aria-hidden>
          <span className={chromeWords.includes(w) ? 'chrome-text' : undefined}>{w}</span>
        </span>
        {i < words.length - 1 ? ' ' : null}
      </Fragment>
    )),
  );
}
