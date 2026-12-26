import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform
} from 'motion/react';
import { ArrowRight, ArrowUp, Info } from 'lucide-react';
import { formatINR } from '../../utils/formatters';

const EXPO = [0.16, 1, 0.3, 1];
const IN_OUT = [0.65, 0, 0.35, 1];
const BACK = [0.22, 1, 0.36, 1];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAYPARTS = ['6 AM – 10 AM', '10 AM – 2 PM', '2 PM – 6 PM', '6 PM – 11 PM'];
const DAYPART_SHORT = ['6–10a', '10–2p', '2–6p', '6–11p'];

const moneyK = (n) => `₹${(Number(n || 0) / 1000).toFixed(1)}k`;
const fillY = (v, max) => (1 - Math.min(1, Math.max(0, v) / Math.max(1, max))) * 100;

function InfoDot({ text }) {
  return (
    <span className="opacity-50 hover:opacity-90 inline-grid place-items-center" title={text} aria-label={text}>
      <Info className="w-3.5 h-3.5" />
    </span>
  );
}

/** 1. Corbel Fleet Performance Gauge (real fleet score, single clean glowing knob) */
const TICKS = 31;
const GAUGE_ARC = 'M30 125 A90 90 0 0 1 210 125';
const TICK_LINES = Array.from({ length: TICKS }, (_, i) => {
  const a = Math.PI - (i / (TICKS - 1)) * Math.PI;
  const r1 = 104;
  const r2 = i % 5 === 0 ? 113 : 109;
  return {
    x1: 120 + r1 * Math.cos(a),
    y1: 125 - r1 * Math.sin(a),
    x2: 120 + r2 * Math.cos(a),
    y2: 125 - r2 * Math.sin(a)
  };
});

export function CorbelFleetGauge({ fleetScore = {}, onViewFleet }) {
  const score = Math.max(0, Math.min(100, Number(fleetScore.score ?? 0)));
  const headline = fleetScore.headline || 'Fleet performance';
  const note = fleetScore.note || 'Real-time score from utilization, profit margin, and collection rate.';
  const id = useId().replace(/:/g, '');
  const reduce = useReducedMotion();
  const v = useMotionValue(0);

  useEffect(() => {
    if (reduce) {
      v.set(score);
      return;
    }
    const ctrl = animate(v, score, { duration: 1.35, ease: IN_OUT });
    return () => ctrl.stop();
  }, [score, reduce, v]);

  const len = useTransform(v, (x) => x / 100);
  const kx = useTransform(v, (x) => 120 + 90 * Math.cos(Math.PI - (x / 100) * Math.PI));
  const ky = useTransform(v, (x) => 125 - 90 * Math.sin(Math.PI - (x / 100) * Math.PI));
  const txt = useTransform(v, (x) => String(Math.round(x)));
  const [lit, setLit] = useState(-1);

  useMotionValueEvent(v, 'change', (x) => {
    const n = x > 0.5 ? Math.round((x / 100) * (TICKS - 1)) : -1;
    setLit((prev) => (prev === n ? prev : n));
  });

  return (
    <section className="cb-ocean-card h-full p-5 flex flex-col justify-between min-w-0">
      <header className="mb-2 flex items-center gap-1.5 text-[15px] font-semibold text-white">
        Fleet score <InfoDot text="Computed from bike utilization, profit margin, and payment collection rate." />
      </header>

      <div className="relative mx-auto mt-1 w-full max-w-[290px]">
        <svg viewBox="0 0 240 136" className="block h-auto w-full overflow-visible" role="img" aria-label={`Fleet score ${score} of 100`}>
          <defs>
            <linearGradient id={`${id}g`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" style={{ stopColor: 'var(--cb-c2)' }} />
              <stop offset="0.55" style={{ stopColor: 'var(--cb-c1)' }} />
              <stop offset="1" style={{ stopColor: 'var(--cb-c4)' }} />
            </linearGradient>
          </defs>
          <g>
            {TICK_LINES.map((t, i) => (
              <line
                key={i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke="rgba(255,255,255,0.9)"
                strokeWidth={2}
                strokeLinecap="round"
                style={{ opacity: i <= lit ? 0.9 : 0.16, transition: 'opacity .25s' }}
              />
            ))}
          </g>
          <path d={GAUGE_ARC} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={16} strokeLinecap="round" />
          <motion.path d={GAUGE_ARC} fill="none" stroke={`url(#${id}g)`} strokeWidth={16} strokeLinecap="round" style={{ pathLength: len }} />
          {/* Single crisp knob positioned accurately along the arc */}
          <motion.circle r={10} cx={kx} cy={ky} fill="#14181e" stroke="rgba(255,255,255,0.95)" strokeWidth={3} />
          <motion.circle r={4} cx={kx} cy={ky} fill="var(--cb-c1)" />
        </svg>

        <div className="absolute inset-x-0 bottom-0 grid justify-items-center gap-0.5">
          <div className="flex items-center gap-1.5">
            <motion.b className="text-[34px] font-bold leading-none tracking-[-0.035em] text-white">
              {txt}
            </motion.b>
            <span className="inline-flex items-center gap-0.5 h-5 px-2 rounded-full text-[11px] font-bold bg-emerald-400/20 text-emerald-300">
              <ArrowUp className="w-3 h-3" /> {fleetScore.utilization ?? 0}%
            </span>
          </div>
          <small className="text-xs text-white/60">of 100 points</small>
        </div>
      </div>

      <div className="mt-4 space-y-1">
        <h3 className="text-sm font-semibold text-white">{headline}</h3>
        <p className="text-xs text-white/70 leading-relaxed">{note}</p>
      </div>

      {onViewFleet && (
        <button
          type="button"
          onClick={onViewFleet}
          className="mt-4 inline-flex items-center gap-1.5 self-start text-xs font-semibold text-white underline underline-offset-4 decoration-white/30 hover:decoration-white"
        >
          View fleet status <ArrowRight className="w-3.5 h-3.5" />
        </button>
      )}
    </section>
  );
}

/** 2. Corbel Monthly Rental Revenue Chart (hatched bars + travelling lens + real tooltip) */
export function CorbelRevenueChart({ monthlyRevenue = {} }) {
  const curYear = monthlyRevenue.year || new Date().getFullYear();
  const prevYear = monthlyRevenue.prevYear || curYear - 1;
  const curArr = Array.isArray(monthlyRevenue.current) && monthlyRevenue.current.length === 12
    ? monthlyRevenue.current
    : Array(12).fill(0);
  const prevArr = Array.isArray(monthlyRevenue.previous) && monthlyRevenue.previous.length === 12
    ? monthlyRevenue.previous
    : Array(12).fill(0);
  const tripsCur = monthlyRevenue.tripsCurrent || Array(12).fill(0);
  const tripsPrev = monthlyRevenue.tripsPrevious || Array(12).fill(0);

  const [yearMode, setYearMode] = useState('cur');
  const currentMonthIdx = new Date().getMonth();
  const [pinned, setPinned] = useState(currentMonthIdx);
  const [shown, setShown] = useState(currentMonthIdx);
  const colsRef = useRef(null);
  const plotRef = useRef(null);
  const [plotH, setPlotH] = useState(224);

  useEffect(() => {
    const el = plotRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.height) setPlotH(entry.contentRect.height);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const data = yearMode === 'cur' ? curArr : prevArr;
  const tripsData = yearMode === 'cur' ? tripsCur : tripsPrev;
  const rawMax = Math.max(...curArr, ...prevArr, 1000);
  const max = Math.ceil((rawMax * 1.15) / 1000) * 1000;
  const nonZero = data.filter((v) => v > 0);
  const avg = nonZero.length ? nonZero.reduce((a, b) => a + b, 0) / nonZero.length : 0;
  const total = data.reduce((a, b) => a + b, 0);
  const v = data[shown] || 0;
  const tripCount = tripsData[shown] || 0;
  const prevSameMo = prevArr[shown] || 0;
  const yoy = yearMode === 'cur' && prevSameMo > 0 ? ((curArr[shown] - prevSameMo) / prevSameMo) * 100 : null;
  const barTop = (plotH * fillY(v, max)) / 100;
  const tipY = Math.max(-8, barTop - 92);

  const nearest = (clientX) => {
    const box = colsRef.current?.getBoundingClientRect();
    if (!box || !box.width) return shown;
    return Math.max(0, Math.min(11, Math.floor(((clientX - box.left) / box.width) * 12)));
  };

  return (
    <section className="cb-pane p-4 sm:p-5 min-w-0">
      <header className="mb-4 flex min-h-8 flex-wrap items-center gap-x-2.5 gap-y-2">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--cb-text)]">
          Rental Revenue <InfoDot text="Real monthly rental booking value across all bikes (in ₹)." />
        </h2>
        <span className="text-xs text-[var(--cb-faint)]">
          {formatINR(total)} in {yearMode === 'cur' ? curYear : prevYear}
        </span>

        <div className="ml-auto inline-flex p-0.5 rounded-full" style={{ background: 'var(--cb-well)' }}>
          {[
            { id: 'prev', label: String(prevYear) },
            { id: 'cur', label: String(curYear) }
          ].map((item) => {
            const on = yearMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setYearMode(item.id)}
                className="px-3 py-1 rounded-full text-xs font-semibold transition-all"
                style={
                  on
                    ? { background: 'var(--cb-glass-3)', color: 'var(--cb-text)' }
                    : { color: 'var(--cb-muted)' }
                }
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <div className="relative pb-7">
        <div ref={plotRef} className="relative h-[205px] sm:h-[234px]">
          {/* Horizontal gridlines */}
          <div className="absolute inset-0 flex flex-col justify-between" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="relative h-0 pl-11">
                <div className="border-t border-dashed" style={{ borderColor: 'var(--cb-line-2)' }} />
                <span className="absolute left-0 -top-2 w-10 text-right text-[10px] sm:text-[11px] text-[var(--cb-faint)]">
                  {max * (1 - i / 4) < 500 ? '₹0' : moneyK(max * (1 - i / 4))}
                </span>
              </div>
            ))}
          </div>

          {/* Dashed Average Line */}
          {avg > 0 && (
            <motion.div
              className="pointer-events-none absolute left-11 right-0 top-0 z-[2] h-0 border-t-[1.5px] border-dashed"
              style={{ borderColor: 'var(--cb-c4)' }}
              animate={{ y: plotH * (1 - avg / max) }}
              transition={{ duration: 0.6, ease: EXPO }}
            >
              <span
                className="absolute -top-[20px] right-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                style={{ background: 'var(--cb-sea-soft)', color: 'var(--cb-sea)' }}
              >
                avg {moneyK(avg)}
              </span>
            </motion.div>
          )}

          {/* Bars + Travelling Lens */}
          <div
            ref={colsRef}
            className="absolute inset-y-0 left-11 right-0 grid grid-cols-12"
            onPointerMove={(e) => {
              if (e.pointerType === 'mouse') {
                const i = nearest(e.clientX);
                if (i !== shown) setShown(i);
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') setShown(pinned);
            }}
            onClick={(e) => {
              const i = nearest(e.clientX);
              setPinned(i);
              setShown(i);
            }}
          >
            {/* Active Glowing Travelling Lens */}
            <motion.div
              className="pointer-events-none absolute inset-y-0 left-0 z-[1] flex justify-center"
              style={{ width: 'calc(100% / 12)' }}
              animate={{ x: `${shown * 100}%` }}
              transition={{ duration: 0.45, ease: EXPO }}
              aria-hidden="true"
            >
              <span className="relative h-full w-[min(30px,68%)] overflow-hidden rounded-full">
                <motion.span
                  className="cb-lens absolute inset-0 rounded-full"
                  animate={{ y: `${fillY(v, max)}%` }}
                  transition={{ duration: 0.5, ease: EXPO }}
                >
                  <span className="absolute left-1/2 top-[6px] -ml-[4px] h-2 w-2 rounded-full bg-white shadow-[0_0_0_4px_rgba(255,255,255,0.28)]" />
                </motion.span>
              </span>
            </motion.div>

            {MONTHS.map((m, i) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setPinned(i);
                  setShown(i);
                }}
                className="relative flex h-full justify-center rounded-[10px]"
                aria-label={`${m}: ${formatINR(data[i])}`}
              >
                <span className="relative h-full w-[min(30px,68%)] overflow-hidden rounded-full">
                  <motion.span
                    className="cb-hatch absolute inset-0 rounded-full"
                    initial={{ y: '100%' }}
                    animate={{ y: `${fillY(data[i], max)}%` }}
                    transition={{ duration: 0.7, ease: EXPO, delay: i * 0.03 }}
                  />
                </span>
                <span
                  className={`absolute -bottom-[24px] text-[10px] sm:text-[11px] ${
                    i === shown ? 'font-bold text-[var(--cb-text)]' : 'text-[var(--cb-faint)]'
                  }`}
                >
                  {m}
                </span>
              </button>
            ))}

            {/* Floating Tooltip riding the lens */}
            <motion.div
              className="pointer-events-none absolute left-0 top-0 z-[4]"
              style={{ width: 'calc(100% / 12)' }}
              animate={{ x: `${shown * 100}%`, y: tipY }}
              transition={{ duration: 0.45, ease: EXPO }}
              aria-hidden="true"
            >
              <motion.div
                className="cb-tip absolute left-1/2 top-0 min-w-[148px] rounded-xl px-3 py-2 text-xs"
                animate={{ x: `-${10 + (shown / 11) * 80}%` }}
                transition={{ duration: 0.45, ease: EXPO }}
              >
                <p className="mb-1 font-bold">
                  {MONTHS[shown]} {yearMode === 'cur' ? curYear : prevYear}
                </p>
                <div className="flex justify-between gap-4">
                  <span className="opacity-70">Revenue</span>
                  <span className="font-semibold">{formatINR(v)}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="opacity-70">Trips</span>
                  <span className="font-semibold">{tripCount}</span>
                </div>
                {yoy !== null && (
                  <div className="flex justify-between gap-4">
                    <span className="opacity-70">vs last yr</span>
                    <span className={`font-semibold ${yoy >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {yoy >= 0 ? '+' : ''}
                      {yoy.toFixed(1)}%
                    </span>
                  </div>
                )}
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** 3. Corbel Booking Heatmap (Real rentals by Weekday × Time Slot) */
export function CorbelBookingHeatmap({ heatmap }) {
  const grid = Array.isArray(heatmap) && heatmap.length === 4
    ? heatmap
    : [Array(7).fill(0), Array(7).fill(0), Array(7).fill(0), Array(7).fill(0)];
  const max = Math.max(...grid.flat(), 1);
  const level = (v) => (v <= 0 ? 0 : Math.max(1, Math.min(4, Math.ceil((v / max) * 4))));
  const [hot, setHot] = useState(null);
  const cardRef = useRef(null);

  const show = (r, c, el) => {
    const card = cardRef.current?.getBoundingClientRect();
    const rc = el.getBoundingClientRect();
    if (!card) return;
    setHot({ r, c, x: rc.left - card.left + rc.width / 2, y: rc.top - card.top });
  };

  return (
    <section ref={cardRef} className="cb-pane relative p-4 sm:p-5 min-w-0">
      <header className="mb-3.5 flex min-h-8 items-center gap-2.5">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--cb-text)]">
          Booking Heatmap <InfoDot text="Real rental pickups grouped by weekday and IST time slot." />
        </h2>
        <div className="ml-auto flex items-center gap-1 text-[10px] sm:text-[11px] text-[var(--cb-faint)]" aria-hidden="true">
          <span>0</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <i key={l} className="h-3.5 w-3.5 rounded" style={{ background: `var(--cb-heat-${l})` }} />
          ))}
          <span>{max}</span>
        </div>
      </header>

      <div
        className="grid grid-cols-[50px_repeat(7,minmax(0,1fr))] sm:grid-cols-[96px_repeat(7,minmax(0,1fr))] items-center gap-[5px] sm:gap-[7px]"
        onPointerLeave={() => setHot(null)}
      >
        <span />
        {DAYS.map((d) => (
          <span key={d} className="text-center text-[10px] sm:text-[11px] text-[var(--cb-faint)]">
            {d}
          </span>
        ))}
        {grid.map((row, r) => (
          <div key={r} className="contents">
            <span className="whitespace-nowrap text-[10px] sm:text-[11px] text-[var(--cb-faint)]">
              <span className="hidden sm:inline">{DAYPARTS[r]}</span>
              <span className="sm:hidden">{DAYPART_SHORT[r]}</span>
            </span>
            {row.map((val, c) => (
              <span
                key={c}
                className="h-7 sm:h-8"
                onPointerEnter={(e) => show(r, c, e.currentTarget)}
                onClick={(e) => show(r, c, e.currentTarget)}
              >
                <motion.i
                  className="block h-full rounded-[7px] sm:rounded-[10px] cursor-pointer"
                  style={{
                    background: `var(--cb-heat-${level(val)})`,
                    boxShadow:
                      hot && hot.r === r && hot.c === c
                        ? '0 0 0 2px var(--cb-bg), 0 0 0 3.5px var(--cb-c1)'
                        : undefined,
                    transition: 'background-color .25s, box-shadow .2s'
                  }}
                  initial={{ scale: 0.5, opacity: 0.35 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5, ease: BACK, delay: 0.05 + (r * 7 + c) * 0.012 }}
                />
              </span>
            ))}
          </div>
        ))}
      </div>

      <AnimatePresence>
        {hot && (
          <motion.div
            className="cb-tip pointer-events-none absolute left-0 top-0 z-[5] grid gap-px whitespace-nowrap rounded-[10px] px-2.5 py-1.5 text-xs"
            initial={{ opacity: 0, scale: 0.94, x: hot.x, y: hot.y - 48 }}
            animate={{ opacity: 1, scale: 1, x: hot.x, y: hot.y - 48 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.18 }}
            style={{ translateX: '-50%' }}
          >
            <b className="font-bold">{grid[hot.r]?.[hot.c] || 0} pickups</b>
            <span className="opacity-70 text-[11px]">
              {DAYS[hot.c]}, {DAYPARTS[hot.r]}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/** 4. Corbel Bookings Mix Donut (Real rental type breakdown) */
const GAP = 1.4;
export function CorbelBookingsDonut({ bookingMix = {} }) {
  const rawParts = Array.isArray(bookingMix.parts) && bookingMix.parts.length > 0
    ? bookingMix.parts
    : [{ label: 'Daily / Multi-day', value: 0 }];
  const total = Math.max(0, Number(bookingMix.total ?? rawParts.reduce((s, p) => s + p.value, 0)));
  const safeTotal = Math.max(1, total);

  const [focus, setFocus] = useState(-1);
  let acc = 0;
  const segs = rawParts.map((p) => {
    const s = { start: acc, len: (p.value / safeTotal) * 100 };
    acc += s.len;
    return s;
  });
  const big = rawParts.reduce((b, p, j) => (p.value > (rawParts[b]?.value ?? 0) ? j : b), 0);
  const k = focus < 0 ? big : focus;
  const activePart = rawParts[k];

  return (
    <section className="cb-pane p-4 sm:p-5 min-w-0">
      <header className="mb-3.5 flex min-h-8 items-center">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--cb-text)]">
          Bookings Mix <InfoDot text="Distribution of all rentals by booking type." />
        </h2>
      </header>

      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,1fr)_154px]">
        <div className="min-w-0">
          <p className="text-[28px] font-bold font-display leading-none tracking-[-0.025em] text-[var(--cb-text)]">
            {total}
          </p>
          <p className="mt-1.5 text-xs text-[var(--cb-faint)]">Total bookings tracked</p>
          <ul className="mt-3.5 grid gap-1">
            {rawParts.map((part, i) => (
              <li key={part.label}>
                <button
                  type="button"
                  onPointerEnter={() => setFocus(i)}
                  onPointerLeave={() => setFocus(-1)}
                  onClick={() => setFocus((f) => (f === i ? -1 : i))}
                  className={`-ml-2 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 transition-all hover:bg-[var(--cb-well)] ${
                    focus >= 0 && focus !== i ? 'opacity-40' : ''
                  }`}
                >
                  <i className="h-2.5 w-2.5 flex-none rounded-[3px]" style={{ background: `var(--cb-c${(i % 5) + 1})` }} />
                  <span className="flex-1 text-left text-xs text-[var(--cb-muted)]">{part.label}</span>
                  <b className="text-xs font-semibold text-[var(--cb-text)]">{part.value}</b>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto aspect-square w-[150px] sm:mx-0">
          <svg viewBox="0 0 160 160" className="block h-full w-full overflow-visible">
            <circle cx="80" cy="80" r="62" fill="none" stroke="var(--cb-well)" strokeWidth={20} />
            {total > 0 &&
              segs.map((s, i) => (
                <motion.circle
                  key={rawParts[i].label}
                  cx="80"
                  cy="80"
                  r="62"
                  fill="none"
                  strokeWidth={20}
                  stroke={`var(--cb-c${(i % 5) + 1})`}
                  className="cursor-pointer"
                  onPointerEnter={() => setFocus(i)}
                  onPointerLeave={() => setFocus(-1)}
                  initial={{ pathLength: 0, rotate: -90 }}
                  animate={{
                    pathLength: Math.max(0, s.len - (segs.length > 1 ? GAP : 0)) / 100,
                    rotate: -90 + (s.start + (segs.length > 1 ? GAP / 2 : 0)) * 3.6,
                    opacity: focus < 0 || focus === i ? 1 : 0.32,
                    scale: focus === i ? 1.05 : 1
                  }}
                  transition={{
                    pathLength: { duration: 0.9, ease: IN_OUT, delay: 0.2 + i * 0.14 },
                    rotate: { duration: 0.9, ease: IN_OUT, delay: 0.2 + i * 0.14 },
                    default: { duration: 0.3, ease: BACK }
                  }}
                  style={{ originX: '50%', originY: '50%' }}
                />
              ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
            <b className="text-[22px] font-bold leading-none text-[var(--cb-text)]">
              {total > 0 && activePart ? Math.round((activePart.value / safeTotal) * 100) : 0}%
            </b>
            <small className="text-[10px] text-[var(--cb-faint)] mt-0.5 max-w-[82px] truncate">
              {activePart?.label || '—'}
            </small>
          </div>
        </div>
      </div>
    </section>
  );
}
