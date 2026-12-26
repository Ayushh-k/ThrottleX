import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';

const IN_OUT = [0.65, 0, 0.35, 1];
const BACK = [0.22, 1, 0.36, 1];

/** Corbel ambient drifting gradient mesh backdrop */
export function CorbelMesh() {
  return (
    <div
      className="cb-mesh pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      aria-hidden="true"
    >
      <i />
      <i />
      <i />
    </div>
  );
}

/** Corbel sliding ink-pill navigation tabs */
export function CorbelPillTabs({ items, value, onSelect, label = 'Primary navigation' }) {
  const track = useRef(null);
  const l = useMotionValue(0);
  const r = useMotionValue(0);
  const t = useMotionValue(0);
  const b = useMotionValue(0);
  const op = useMotionValue(0);
  const clip = useTransform([l, r, t, b], ([a, c, d, e]) => `inset(${d}px ${c}px ${e}px ${a}px round 999px)`);
  const prev = useRef(null);
  const reduce = useReducedMotion();

  const place = useCallback(
    (animated) => {
      const box = track.current;
      if (!box) return;
      const el = value ? box.querySelector(`[data-tab="${value}"]`) : null;
      if (!el || !el.offsetWidth) {
        animate(op, 0, { duration: 0.2 });
        prev.current = null;
        return;
      }
      const W = box.scrollWidth;
      const H = box.offsetHeight;
      const L0 = el.offsetLeft;
      const R0 = W - (el.offsetLeft + el.offsetWidth);
      t.set(el.offsetTop);
      b.set(H - (el.offsetTop + el.offsetHeight));
      const p = prev.current;
      prev.current = [L0, R0];
      if (!animated || reduce || !p) {
        l.set(L0);
        r.set(R0);
        animate(op, 1, { duration: p || !animated ? 0 : 0.2 });
        return;
      }
      animate(op, 1, { duration: 0.2 });
      const right = L0 > p[0];
      animate(l, L0, { duration: right ? 0.5 : 0.32, ease: right ? IN_OUT : BACK });
      animate(r, R0, { duration: right ? 0.32 : 0.5, ease: right ? BACK : IN_OUT });
    },
    [value, reduce, l, r, t, b, op]
  );

  useLayoutEffect(() => {
    place(true);
  }, [place, items.length]);

  useEffect(() => {
    const box = track.current;
    if (!box) return;
    const ro = new ResizeObserver(() => place(false));
    ro.observe(box);
    return () => ro.disconnect();
  }, [place]);

  const row = (copy) =>
    items.map((it) => {
      const on = it.id === value;
      const cls =
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold px-3.5 py-1.5 text-xs transition-colors';
      return copy ? (
        <span key={it.id} className={cls}>
          {it.label}
        </span>
      ) : (
        <button
          key={it.id}
          type="button"
          data-tab={it.id}
          aria-current={on ? 'page' : undefined}
          onClick={() => onSelect(it.id)}
          className={`${cls} relative z-[1] ${on ? '' : 'text-slate-500 dark:text-slate-400 hover:text-[var(--cb-text)] hover:bg-[var(--cb-well)]'}`}
        >
          {it.label}
        </button>
      );
    });

  return (
    <nav
      aria-label={label}
      className="cb-noscroll min-w-0 max-w-full overflow-x-auto rounded-full"
      style={{
        background: 'var(--cb-glass)',
        boxShadow: 'inset 0 0 0 1px var(--cb-rim)',
        backdropFilter: 'blur(12px)'
      }}
    >
      <div ref={track} className="relative flex w-max gap-0.5 p-1">
        {row(false)}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] flex gap-0.5 p-1"
          style={{
            background: 'var(--cb-pill)',
            color: 'var(--cb-on-pill)',
            clipPath: clip,
            opacity: op
          }}
        >
          {row(true)}
        </motion.span>
      </div>
    </nav>
  );
}
