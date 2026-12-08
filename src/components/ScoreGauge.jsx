import { getScoreTier } from '../utils/score';

export function ScoreBadge({ score, showLabel = false, size = 'md' }) {
  const tier = getScoreTier(score);
  const sizeClass =
    size === 'lg'
      ? 'px-3 py-1 text-sm font-bold'
      : size === 'sm'
      ? 'px-2 py-0.5 text-xs font-bold'
      : 'px-2.5 py-0.5 text-xs font-bold';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${tier.badgeClass} ${sizeClass}`}
      aria-label={`Walkability score ${score} out of 100, ${tier.label}`}
    >
      <span className={`h-2 w-2 rounded-full ${tier.fillClass}`} aria-hidden="true" />
      <span>{score}/100</span>
      {showLabel && <span className="font-medium opacity-90">· {tier.label}</span>}
    </span>
  );
}

export default function ScoreGauge({ score = 0, label = 'Walkability Score', size = 210 }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const tier = getScoreTier(clamped);

  const radius = 80;
  const circumference = Math.PI * radius; // semicircle arc length
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative" style={{ width: size, height: size * 0.62 }}>
        <svg viewBox="0 0 200 120" className="w-full h-full overflow-visible" aria-hidden="true">
          {/* Background arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="16"
            strokeLinecap="round"
          />
          {/* Progress arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke={tier.stroke}
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 600ms ease-out' }}
          />
        </svg>
        <div className="absolute inset-x-0 bottom-1 flex flex-col items-center">
          <span className="text-4xl font-extrabold tracking-tight text-slate-900">{clamped}</span>
          <span className={`text-xs font-semibold uppercase tracking-wide ${tier.textClass}`}>
            {tier.label}
          </span>
        </div>
      </div>
      {label && <p className="mt-1 text-xs font-medium text-slate-500">{label}</p>}
    </div>
  );
}
