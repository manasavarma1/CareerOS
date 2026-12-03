import React from 'react';

interface ReadinessRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export const ReadinessRing: React.FC<ReadinessRingProps> = ({
  score,
  size = 132,
  strokeWidth = 10,
  label = 'Readiness',
}) => {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-label={`${label}: ${clamped} out of 100`}>
        <defs>
          <linearGradient id="careeros-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#A78BFA" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#careeros-ring-grad)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono-num text-3xl font-semibold text-slate-50 leading-none">
          {clamped}
        </span>
        <span className="mt-1 text-[11px] font-medium text-slate-400">{label}</span>
      </div>
    </div>
  );
};

interface RadarPillar {
  label: string;
  score: number;
}

export const ReadinessRadarChart: React.FC<{ pillars: RadarPillar[] }> = ({ pillars }) => {
  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 82;
  const levels = [25, 50, 75, 100];

  const angleForIndex = (i: number) => (Math.PI * 2 * i) / pillars.length - Math.PI / 2;

  const pointAt = (i: number, pct: number) => {
    const a = angleForIndex(i);
    const r = (Math.max(8, pct) / 100) * maxR;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  };

  const polygonPoints = pillars
    .map((p, i) => {
      const [x, y] = pointAt(i, p.score);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[260px] mx-auto" role="img" aria-label="Career Readiness Radar">
      {levels.map((lvl) => {
        const pts = pillars
          .map((_, i) => {
            const [x, y] = pointAt(i, lvl);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ');
        return (
          <polygon
            key={lvl}
            points={pts}
            fill="none"
            stroke="rgba(148, 163, 184, 0.14)"
            strokeWidth={1}
          />
        );
      })}
      {pillars.map((_, i) => {
        const [x, y] = pointAt(i, 100);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={x}
            y2={y}
            stroke="rgba(148, 163, 184, 0.14)"
            strokeWidth={1}
          />
        );
      })}
      <polygon
        points={polygonPoints}
        fill="rgba(99, 102, 241, 0.24)"
        stroke="#818CF8"
        strokeWidth={2}
      />
      {pillars.map((p, i) => {
        const [x, y] = pointAt(i, p.score);
        const [lx, ly] = pointAt(i, 122);
        const shortLabel = p.label.split(' ')[0];
        return (
          <g key={p.label}>
            <circle cx={x} cy={y} r={3.5} fill="#A78BFA" />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-slate-300 text-[10px] font-medium"
            >
              {shortLabel}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
