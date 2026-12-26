import React from 'react';

export default function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendPositive,
  accent = 'orange',
  tone = null, // Optional Corbel solid tile: 'sky' | 'mint' | 'lemon' | 'coral'
  onClick
}) {
  const iconBg = {
    orange: 'bg-brand-orange/10 text-brand-orange border-brand-orange/20',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    blue: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
    rose: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
  }[accent] || 'bg-brand-orange/10 text-brand-orange border-brand-orange/20';

  const valStr = value != null ? String(value) : '';
  const isLongValue = valStr.length > 7;

  if (tone) {
    return (
      <div
        onClick={onClick}
        title={valStr}
        className={`cb-tile cb-${tone} relative p-4 sm:p-5 transition-all duration-200 min-w-0 overflow-hidden card-pressable ${
          onClick ? 'cursor-pointer' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p
              className="text-[11px] sm:text-xs font-semibold truncate"
              style={{ color: 'var(--tile-muted)' }}
            >
              {title}
            </p>
            <h3
              className={`mt-1.5 font-bold font-display tracking-[-0.025em] whitespace-nowrap overflow-hidden ${
                isLongValue ? 'text-xl sm:text-2xl' : 'text-[22px] sm:text-[26px]'
              }`}
              style={{ color: 'var(--tile-ink)' }}
            >
              {value}
            </h3>
          </div>

          {Icon && (
            <div
              className="p-2 rounded-xl shrink-0"
              style={{ background: 'rgba(0,0,0,0.08)', color: 'var(--tile-ink)' }}
            >
              <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          )}
        </div>

        {(subtitle || trend) && (
          <div
            className="mt-3 pt-2.5 border-t border-dashed flex items-center justify-between text-xs gap-1.5 min-w-0"
            style={{ borderColor: 'var(--tile-line)' }}
          >
            {subtitle && (
              <span
                className="text-[11px] font-medium truncate flex-1 min-w-0"
                style={{ color: 'var(--tile-muted)' }}
              >
                {subtitle}
              </span>
            )}
            {trend && (
              <span
                className="font-bold px-2 py-0.5 rounded-full text-[10px] shrink-0"
                style={{
                  background: trendPositive ? 'rgba(22,163,74,0.16)' : 'rgba(220,38,38,0.16)',
                  color: trendPositive ? '#14532d' : '#7f1d1d'
                }}
              >
                {trend}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      title={valStr}
      className={`cb-pane group p-3.5 sm:p-4 lg:p-5 transition-all duration-200 min-w-0 overflow-hidden card-pressable ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-1.5">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400 truncate">
            {title}
          </p>
          <h3
            className={`mt-1 sm:mt-1.5 font-bold font-display tracking-tight text-white whitespace-nowrap overflow-hidden ${
              isLongValue
                ? 'text-base sm:text-lg lg:text-xl xl:text-2xl'
                : 'text-lg sm:text-xl lg:text-2xl'
            }`}
          >
            {value}
          </h3>
        </div>

        {Icon && (
          <div className={`p-1.5 sm:p-2 lg:p-2.5 rounded-xl border shrink-0 ${iconBg}`}>
            <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 lg:w-5 lg:h-5" />
          </div>
        )}
      </div>

      {(subtitle || trend) && (
        <div className="mt-2 sm:mt-3 flex items-center justify-between text-xs gap-1 min-w-0">
          {subtitle && (
            <span className="text-[10px] sm:text-xs text-slate-400 truncate flex-1 min-w-0">
              {subtitle}
            </span>
          )}
          {trend && (
            <span
              className={`font-semibold px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] shrink-0 ${
                trendPositive
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'bg-rose-500/10 text-rose-400'
              }`}
            >
              {trend}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
