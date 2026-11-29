'use client';

import { MONTH_COLORS } from './colors';

type ScaleKey = 'year' | 'month' | 'week' | 'day';

interface MonthBackgroundProps {
  scale: ScaleKey;
}

export function MonthBackground({ scale }: MonthBackgroundProps) {
  const isYearView = scale === 'year';
  const isDayView = scale === 'day';

  if (isYearView) {
    return (
      <div className="pointer-events-none absolute inset-0" style={{ top: '64px' }}>
        {/* Colored background bands using CSS linear-gradient */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(to right,
              ${MONTH_COLORS[0]} 0%, ${MONTH_COLORS[0]} 8.33%, transparent 8.33%, transparent 8.83%,
              ${MONTH_COLORS[1]} 8.83%, ${MONTH_COLORS[1]} 16.67%, transparent 16.67%, transparent 17.17%,
              ${MONTH_COLORS[2]} 17.17%, ${MONTH_COLORS[2]} 25%, transparent 25%, transparent 25.5%,
              ${MONTH_COLORS[3]} 25.5%, ${MONTH_COLORS[3]} 33.33%, transparent 33.33%, transparent 33.83%,
              ${MONTH_COLORS[4]} 33.83%, ${MONTH_COLORS[4]} 41.67%, transparent 41.67%, transparent 42.17%,
              ${MONTH_COLORS[5]} 42.17%, ${MONTH_COLORS[5]} 50%, transparent 50%, transparent 50.5%,
              ${MONTH_COLORS[6]} 50.5%, ${MONTH_COLORS[6]} 58.33%, transparent 58.33%, transparent 58.83%,
              ${MONTH_COLORS[7]} 58.83%, ${MONTH_COLORS[7]} 66.67%, transparent 66.67%, transparent 67.17%,
              ${MONTH_COLORS[8]} 67.17%, ${MONTH_COLORS[8]} 75%, transparent 75%, transparent 75.5%,
              ${MONTH_COLORS[9]} 75.5%, ${MONTH_COLORS[9]} 83.33%, transparent 83.33%, transparent 83.83%,
              ${MONTH_COLORS[10]} 83.83%, ${MONTH_COLORS[10]} 91.67%, transparent 91.67%, transparent 92.17%,
              ${MONTH_COLORS[11]} 92.17%, ${MONTH_COLORS[11]} 100%)`,
            opacity: 0.7
          }}
        />

        {/* Month number labels */}
        <div className="absolute inset-0">
          {MONTH_COLORS.map((_, index) => (
            <span
              key={`label-${index}`}
              className="absolute text-xl font-bold text-white"
              style={{
                left: `${(index + 0.5) * (100/12)}%`,
                top: '50%',
                transform: 'translate(-50%, -50%)',
                textShadow: '2px 2px 4px rgba(0,0,0,0.5)'
              }}
            >
              {index + 1}
            </span>
          ))}
        </div>

        {/* Legend */}
        <div className="absolute bottom-2 left-3 text-sm font-bold px-4 py-2 rounded bg-white/90 shadow">
          2026 Months
        </div>
      </div>
    );
  }

  if (isDayView) {
    // Day view: each column is a month, with month name label at top and number below
    return (
      <div className="pointer-events-none absolute inset-0" style={{ top: '64px' }}>
        {/* Colored background bands for each month */}
        <div
          className="absolute inset-0"
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(12, 1fr)`,
            opacity: 0.7
          }}
        >
          {MONTH_COLORS.map((color, index) => (
            <div key={index} style={{ backgroundColor: color, height: '100%' }} />
          ))}
        </div>

        {/* Month name labels at top */}
        <div className="absolute inset-0" style={{ display: 'grid', gridTemplateColumns: `repeat(12, 1fr)` }}>
          {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((name, index) => (
            <div key={index} style={{ height: '40px', textAlign: 'center' }}>
              <span className="text-sm font-bold text-white" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.5)' }}>
                {name}
              </span>
            </div>
          ))}
        </div>

        {/* Month number labels */}
        <div className="absolute inset-0" style={{ display: 'grid', gridTemplateColumns: `repeat(12, 1fr)` }}>
          {MONTH_COLORS.map((_, index) => (
            <span
              key={`label-${index}`}
              className="absolute text-xl font-bold text-white"
              style={{
                left: `${(index + 0.5) * (100/12)}%`,
                top: '40%',
                transform: 'translate(-50%, -50%)',
                textShadow: '2px 2px 4px rgba(0,0,0,0.5)'
              }}
            >
              {index + 1}
            </span>
          ))}
        </div>

        {/* Legend */}
        <div className="absolute bottom-2 left-3 text-sm font-bold px-4 py-2 rounded bg-white/90 shadow">
          Days by Month
        </div>
      </div>
    );
  }

  // Other scales don't show month background
  return null;
}
