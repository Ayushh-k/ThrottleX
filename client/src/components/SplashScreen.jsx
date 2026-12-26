import React from 'react';
import { motion } from 'motion/react';
import { CorbelMesh } from './ui/corbel-primitives';

const LETTERS = 'THROTTLE'.split('');
const TICKS = Array.from({ length: 19 }, (_, i) => {
  const angle = -210 + (i / 18) * 240; // sweeps left-bottom to right-bottom
  const rad = (angle * Math.PI) / 180;
  const r1 = 68;
  const r2 = i % 3 === 0 ? 78 : 74;
  return {
    x1: 90 + r1 * Math.cos(rad),
    y1: 90 + r1 * Math.sin(rad),
    x2: 90 + r2 * Math.cos(rad),
    y2: 90 + r2 * Math.sin(rad),
    isRedline: i >= 14
  };
});

export default function SplashScreen() {
  return (
    <div className="relative isolate min-h-screen w-full flex flex-col items-center justify-center bg-brand-dark text-[var(--cb-text)] overflow-hidden select-none">
      <CorbelMesh />

      {/* Center pulsing radial glow */}
      <motion.div
        className="pointer-events-none absolute w-[360px] h-[360px] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(255,85,0,0.28) 0%, rgba(255,85,0,0) 70%)'
        }}
        initial={{ scale: 0.7, opacity: 0.4 }}
        animate={{ scale: [0.85, 1.15, 0.95], opacity: [0.35, 0.75, 0.45] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Rev-Counter Tachometer Emblem */}
      <div className="relative w-[180px] h-[180px] flex items-center justify-center">
        <svg viewBox="0 0 180 180" className="absolute inset-0 w-full h-full overflow-visible">
          <defs>
            <linearGradient id="txSplashArc" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffab7a" />
              <stop offset="55%" stopColor="#ff5500" />
              <stop offset="100%" stopColor="#ef4444" />
            </linearGradient>
          </defs>

          {/* Outer tachometer ticks */}
          {TICKS.map((t, i) => (
            <motion.line
              key={i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.isRedline ? '#ef4444' : 'currentColor'}
              strokeWidth={i % 3 === 0 ? 2.6 : 1.6}
              strokeLinecap="round"
              initial={{ opacity: 0.08 }}
              animate={{ opacity: [0.12, t.isRedline ? 0.95 : 0.75, 0.25] }}
              transition={{
                duration: 1.4,
                delay: i * 0.045,
                repeat: Infinity,
                repeatDelay: 0.3,
                ease: 'easeOut'
              }}
            />
          ))}

          {/* Base track ring */}
          <circle
            cx="90"
            cy="90"
            r="56"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.1"
            strokeWidth="6"
          />

          {/* Sweeping orange rev arc */}
          <motion.circle
            cx="90"
            cy="90"
            r="56"
            fill="none"
            stroke="url(#txSplashArc)"
            strokeWidth="6"
            strokeLinecap="round"
            style={{ rotate: 145, originX: '90px', originY: '90px' }}
            initial={{ pathLength: 0.08, opacity: 0.9 }}
            animate={{ pathLength: [0.08, 0.85, 0.32, 0.92, 0.65] }}
            transition={{
              duration: 2.2,
              repeat: Infinity,
              ease: [0.16, 1, 0.3, 1]
            }}
          />
        </svg>

        {/* Logo X core badge */}
        <motion.div
          className="relative w-20 h-20 rounded-2xl flex items-center justify-center border border-white/15 shadow-[0_0_35px_rgba(255,85,0,0.35)]"
          style={{ background: 'rgba(18, 20, 24, 0.92)' }}
          initial={{ scale: 0.6, opacity: 0, rotate: -12 }}
          animate={{ scale: [1, 1.05, 1], opacity: 1, rotate: 0 }}
          transition={{
            opacity: { duration: 0.45 },
            rotate: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
            scale: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
          }}
        >
          <img
            src="/logo-x.png"
            alt="THROTTLEX"
            className="w-11 h-11 object-contain drop-shadow-[0_0_16px_rgba(255,85,0,0.65)]"
          />
        </motion.div>
      </div>

      {/* Staggered Letter Reveal: THROTTLEX */}
      <div className="mt-4 flex items-baseline tracking-[0.22em] font-display font-black text-2xl sm:text-3xl overflow-hidden">
        {LETTERS.map((ch, i) => (
          <motion.span
            key={i}
            initial={{ y: 28, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.55, delay: 0.08 + i * 0.04, ease: [0.16, 1, 0.3, 1] }}
            className="inline-block"
          >
            {ch}
          </motion.span>
        ))}
        <motion.span
          initial={{ y: 28, opacity: 0, scale: 0.6 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.44, ease: [0.22, 1.35, 0.36, 1] }}
          className="inline-block text-brand-orange drop-shadow-[0_0_16px_rgba(255,85,0,0.55)]"
        >
          X
        </motion.span>
      </div>

      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 0.72, y: 0 }}
        transition={{ duration: 0.55, delay: 0.5 }}
        className="mt-1.5 text-[10px] sm:text-[11px] font-bold tracking-[0.38em] uppercase text-[var(--cb-faint)]"
      >
        OWN THE ROAD.
      </motion.p>

      {/* Racing Rev Progress Bar */}
      <div className="mt-7 w-44 h-1 rounded-full overflow-hidden bg-current/10" style={{ background: 'var(--cb-well)' }}>
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg, #ffab7a, #ff5500, #ef4444)' }}
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ duration: 1.15, repeat: Infinity, ease: [0.65, 0, 0.35, 1] }}
        />
      </div>
    </div>
  );
}
