import { useEffect, useState } from 'react';
import { getCountdownParts } from '../lib/format';

interface CountdownProps {
  targetWatIso: string;
  variant?: 'hero' | 'cards';
}

export function Countdown({ targetWatIso, variant = 'cards' }: CountdownProps) {
  const [parts, setParts] = useState(() => getCountdownParts(targetWatIso));

  useEffect(() => {
    setParts(getCountdownParts(targetWatIso));
    const timer = window.setInterval(() => {
      setParts(getCountdownParts(targetWatIso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [targetWatIso]);

  const items = [
    { label: 'Days', value: parts.days },
    { label: 'Hours', value: parts.hours },
    { label: 'Minutes', value: parts.minutes },
    { label: 'Seconds', value: parts.seconds },
  ];

  if (variant === 'hero') {
    return (
      <div
        className="grid grid-cols-4 gap-2 sm:gap-3"
        aria-label="JAMSUMMIT countdown timer (WAT, UTC+1)"
      >
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-white/15 bg-white/10 px-2 py-2.5 text-center backdrop-blur-sm sm:px-3"
          >
            <div className="text-lg font-extrabold tabular-nums text-white sm:text-2xl">
              {item.value}
            </div>
            <div className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-blue-100 sm:text-[10px]">
              {item.label}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5"
      aria-label="JAMSUMMIT countdown timer (WAT, UTC+1)"
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-2xl border border-cfi-border bg-white px-4 py-5 text-center shadow-xl shadow-blue-950/10 sm:py-7"
        >
          <div className="text-3xl font-extrabold tabular-nums text-cfi-royal sm:text-5xl">
            {item.value}
          </div>
          <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            {item.label}
          </div>
        </div>
      ))}
    </div>
  );
}
