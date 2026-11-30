import React from 'react';

const CircularGauge = ({
  score = 0,
  label = 'Score',
  sublabel = '',
  size = 140,
  strokeWidth = 10,
}) => {
  const normalizedScore = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (normalizedScore / 100) * circumference;

  // Determine color theme based on score thresholds
  let strokeColor = '#6366f1'; // Indigo
  let glowColor = 'rgba(99, 102, 241, 0.25)';
  let textColor = 'text-indigo-400';
  let badgeBg = 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20';

  if (normalizedScore >= 85) {
    strokeColor = '#10b981'; // Emerald
    glowColor = 'rgba(16, 185, 129, 0.25)';
    textColor = 'text-emerald-400';
    badgeBg = 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20';
  } else if (normalizedScore >= 70) {
    strokeColor = '#6366f1'; // Indigo
    glowColor = 'rgba(99, 102, 241, 0.25)';
    textColor = 'text-indigo-400';
    badgeBg = 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20';
  } else if (normalizedScore >= 55) {
    strokeColor = '#f59e0b'; // Amber
    glowColor = 'rgba(245, 158, 11, 0.25)';
    textColor = 'text-amber-400';
    badgeBg = 'bg-amber-500/10 text-amber-300 border-amber-500/20';
  } else {
    strokeColor = '#f43f5e'; // Rose
    glowColor = 'rgba(244, 63, 94, 0.25)';
    textColor = 'text-rose-400';
    badgeBg = 'bg-rose-500/10 text-rose-300 border-rose-500/20';
  }

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-slate-800/60 rounded-2xl border border-slate-700/60 backdrop-blur-sm shadow-lg">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          className="transform -rotate-90 drop-shadow-md"
        >
          {/* Background Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#1e293b"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {/* Animated Progress Circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            style={{
              transition: 'stroke-dashoffset 1s ease-out, stroke 0.5s ease',
              filter: `drop-shadow(0 0 6px ${glowColor})`,
            }}
          />
        </svg>

        {/* Center Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className={`text-3xl font-bold tracking-tight ${textColor}`}>
            {normalizedScore}
            <span className="text-sm font-normal text-slate-400">%</span>
          </span>
          <span className="max-w-[76px] truncate text-[9px] font-semibold uppercase tracking-wider text-slate-400 mt-0.5 text-center leading-none">
            {sublabel || (normalizedScore >= 80 ? 'High' : normalizedScore >= 65 ? 'Moderate' : 'Low')}
          </span>
        </div>
      </div>

      <div className="mt-3 text-center">
        <h4 className="text-sm font-semibold text-slate-200">{label}</h4>
      </div>
    </div>
  );
};

export default CircularGauge;
