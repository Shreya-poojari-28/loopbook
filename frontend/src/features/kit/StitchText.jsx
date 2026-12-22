import { useEffect, useRef, useState } from 'react';
import { explain, showToken, tokenize } from './terms.js';

/**
 * A stitch abbreviation with its meaning on hover (mouse) or tap (touch). Tapping it inside a
 * row doesn't tick the row. Keyboard and screen reader users get the same meanings from the
 * glossary under the pattern (rows hold many abbreviations; one tab stop each would be a lot).
 */
function Stitch({ children, meaning }) {
  const [open, setOpen] = useState(false);
  const pointer = useRef('mouse');
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (!ref.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <abbr
      ref={ref}
      className="relative cursor-help underline decoration-accent decoration-dotted underline-offset-2"
      onPointerDown={(e) => {
        pointer.current = e.pointerType;
      }}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)}
      onClick={(e) => {
        e.stopPropagation();
        setOpen((was) => (pointer.current === 'mouse' ? true : !was));
      }}
    >
      {children}
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-20 mb-1.5 w-max max-w-[15rem] -translate-x-1/2 rounded-md bg-ink px-2.5 py-1.5 text-left text-[12.5px] font-normal text-bg normal-case shadow-pop"
        >
          {meaning}
        </span>
      )}
    </abbr>
  );
}

/**
 * Pattern text in the terms the reader chose, with stitch abbreviations explained.
 * `from`: the terms it was written in; `own`: the design's { code: meaning }.
 */
export function StitchText({ text, from, to, own }) {
  return tokenize(text, from, Object.keys(own)).map((part, i) => {
    if (typeof part === 'string') return part;
    const meaning = explain(part, from, to, own);
    const shown = showToken(part, from, to);
    return meaning ? (
      <Stitch key={i} meaning={meaning}>
        {shown}
      </Stitch>
    ) : (
      shown
    );
  });
}
