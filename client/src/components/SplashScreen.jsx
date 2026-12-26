import React from 'react';
import { ArrowRight } from 'lucide-react';
import { LoadingAnimation } from './ui/loading-animation';
import { useTheme } from '../context/ThemeContext';
import { BIKE_FRAMES } from '../data/bikeFrames';

const THROTTLEX_ROWS = [
  [['THROTTLE'], ['X', 'frame']],
  [['Own the '], ['road', 'frame'], ['.']]
];

export default function SplashScreen({ onSkip }) {
  const { isDark } = useTheme();

  const colors = isDark
    ? { accent: '#FF5500', blue: '#38BDF8', ink: '#F3F4F6', tint: '#0A0A0C' }
    : { accent: '#FF5000', blue: '#1F3BFF', ink: '#23262F', tint: '#FFEEE6' };

  return (
    <div className="fixed inset-0 z-[200] overflow-hidden">
      <LoadingAnimation
        name="THROTTLEX"
        role="Fleet Manager"
        rows={THROTTLEX_ROWS}
        cta="Enter Garage"
        loadingLabel="Starting your fleet"
        readyLabel="Fleet ready"
        size={0.58}
        spread={1}
        showReveal={true}
        autoplay={true}
        frames={BIKE_FRAMES}
        colors={colors}
        onComplete={onSkip}
        className="h-screen w-screen"
      />

      {/* Instant Skip button so users are never delayed */}
      {onSkip && (
        <button
          type="button"
          onClick={onSkip}
          className="fixed right-5 bottom-6 z-[210] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider border backdrop-blur-md transition-all active:scale-95"
          style={{
            background: isDark ? 'rgba(18,20,24,0.85)' : 'rgba(255,255,255,0.85)',
            borderColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(35,38,47,0.2)',
            color: colors.ink
          }}
        >
          <span>Skip</span>
          <ArrowRight className="w-3.5 h-3.5 text-brand-orange" />
        </button>
      )}
    </div>
  );
}
