import React from 'react';
import { CONNECTION_STAGE_LABELS, EcuConnectionStage } from '../protocol/models';

export const StatusBadgePill: React.FC<{
  stage: EcuConnectionStage;
  isPolling: boolean;
  className?: string;
}> = ({ stage, isPolling, className = '' }) => {
  const color =
    stage === EcuConnectionStage.CONNECTED
      ? '#18C964'
      : stage === EcuConnectionStage.DISCONNECTED
        ? '#FFB020'
        : '#00D4FF';

  const pulsing =
    isPolling ||
    stage === EcuConnectionStage.FAST_INIT_WAKEUP ||
    stage === EcuConnectionStage.SESSION_INIT;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${className}`}
      style={{
        backgroundColor: `${color}24`,
        border: `1px solid ${color}73`,
      }}
    >
      <span
        className={`h-2 w-2 rounded-full ${pulsing ? 'animate-pulse' : ''}`}
        style={{ backgroundColor: color }}
      />
      <span style={{ color }}>{CONNECTION_STAGE_LABELS[stage]}</span>
    </div>
  );
};

export const RpmTachometerGauge: React.FC<{
  rpm: number | null;
  maxRpm?: number;
}> = ({ rpm, maxRpm = 12000 }) => {
  const fraction = rpm !== null ? Math.min(1, Math.max(0, rpm / maxRpm)) : 0;
  const startAngle = 135;
  const sweepTotal = 270;
  const size = 230;
  const cx = size / 2;
  const cy = size / 2;
  const r = 92;

  const polar = (angleDeg: number, radius: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const arcPath = (startDeg: number, sweepDeg: number, radius: number) => {
    const p1 = polar(startDeg, radius);
    const p2 = polar(startDeg + sweepDeg, radius);
    const largeArc = sweepDeg > 180 ? 1 : 0;
    return `M ${p1.x} ${p1.y} A ${radius} ${radius} 0 ${largeArc} 1 ${p2.x} ${p2.y}`;
  };

  const needleAngle = startAngle + sweepTotal * fraction;
  const needleTip = polar(needleAngle, 76);

  return (
    <div className="relative flex h-[230px] w-[230px] items-center justify-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id="rpmArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00D4FF" />
            <stop offset="65%" stopColor="#00D4FF" />
            <stop offset="85%" stopColor="#FFB020" />
            <stop offset="100%" stopColor="#E5192D" />
          </linearGradient>
        </defs>

        {/* Background arc */}
        <path
          d={arcPath(startAngle, sweepTotal, r)}
          fill="none"
          stroke="var(--surface-variant)"
          strokeWidth={14}
          strokeLinecap="round"
        />

        {/* Redline zone */}
        <path
          d={arcPath(startAngle + sweepTotal * 0.8, sweepTotal * 0.2, r)}
          fill="none"
          stroke="rgba(229, 25, 45, 0.35)"
          strokeWidth={14}
          strokeLinecap="round"
        />

        {/* Active RPM sweep */}
        {rpm !== null && fraction > 0.005 && (
          <path
            d={arcPath(startAngle, sweepTotal * fraction, r)}
            fill="none"
            stroke="url(#rpmArcGrad)"
            strokeWidth={14}
            strokeLinecap="round"
            style={{ transition: 'all 120ms ease-out' }}
          />
        )}

        {/* Tick marks 0..12 */}
        {Array.from({ length: 13 }).map((_, step) => {
          const angle = startAngle + (sweepTotal / 12) * step;
          const outer = polar(angle, r - 12);
          const inner = polar(angle, r - 22);
          const isRedline = step >= 10;
          return (
            <line
              key={step}
              x1={outer.x}
              y1={outer.y}
              x2={inner.x}
              y2={inner.y}
              stroke={isRedline ? '#E5192D' : 'var(--on-surface-variant)'}
              strokeOpacity={isRedline ? 1 : 0.7}
              strokeWidth={step % 2 === 0 ? 3 : 1.5}
              strokeLinecap="round"
            />
          );
        })}

        {/* Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={needleTip.x}
          y2={needleTip.y}
          stroke={rpm === null ? 'var(--on-surface-variant)' : '#E5192D'}
          strokeOpacity={rpm === null ? 0.4 : 1}
          strokeWidth={3.5}
          strokeLinecap="round"
          style={{ transition: 'all 120ms ease-out' }}
        />
        <circle
          cx={cx}
          cy={cy}
          r={7}
          fill={rpm === null ? 'var(--on-surface-variant)' : '#E5192D'}
          fillOpacity={rpm === null ? 0.4 : 1}
        />
      </svg>

      <div className="pointer-events-none absolute flex flex-col items-center pt-16">
        <span
          className="font-mono-num text-[34px] font-bold leading-none"
          style={{ color: rpm === null ? 'var(--on-surface-variant)' : 'var(--on-surface)' }}
        >
          {rpm ?? '--'}
        </span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--on-surface-variant)]">
          RPM (x1)
        </span>
      </div>
    </div>
  );
};

export const TelemetrySparkline: React.FC<{
  rpmSamples: number[];
  tpsSamples: number[];
}> = ({ rpmSamples, tpsSamples }) => {
  const w = 500;
  const h = 86;

  const buildPoints = (values: number[], maxVal: number) => {
    return values
      .map((v, idx) => {
        const x = (idx / Math.max(1, values.length - 1)) * w;
        const y = h - Math.min(1, Math.max(0, v / maxVal)) * h;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const rpmMax = Math.max(4000, ...rpmSamples, 12000);

  return (
    <div className="w-full">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-sm font-semibold">Grafik Tren Real-Time</span>
        <div className="flex items-center gap-3 text-[11px] text-[var(--on-surface-variant)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--secondary)]" />
            RPM
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--primary)]" />
            TPS %
          </span>
        </div>
      </div>

      <div className="flex h-[86px] w-full items-center justify-center rounded-xl border border-[var(--outline)] bg-[var(--bg)]/60 p-2">
        {rpmSamples.length < 2 && tpsSamples.length < 2 ? (
          <span className="text-xs text-[var(--on-surface-variant)]">
            Menunggu sampel data K-Line dari ECU...
          </span>
        ) : (
          <svg
            viewBox={`0 0 ${w} ${h}`}
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            {[0.25, 0.5, 0.75].map((frac) => (
              <line
                key={frac}
                x1={0}
                y1={h * frac}
                x2={w}
                y2={h * frac}
                stroke="var(--outline)"
                strokeOpacity={0.35}
                strokeWidth={1}
              />
            ))}
            {rpmSamples.length >= 2 && (
              <polyline
                fill="none"
                stroke="var(--secondary)"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                points={buildPoints(rpmSamples, rpmMax)}
              />
            )}
            {tpsSamples.length >= 2 && (
              <polyline
                fill="none"
                stroke="var(--primary)"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                points={buildPoints(tpsSamples, 100)}
              />
            )}
          </svg>
        )}
      </div>
    </div>
  );
};
