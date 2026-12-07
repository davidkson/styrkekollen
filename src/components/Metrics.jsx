/*
 * Shared metric pieces (#78): ring gauge and key-metric row. Colours come from
 * theme variables (--ring-*, --trend-*), so they work in every theme.
 */

const RING_SIZE = 96;
const RING_STROKE = 10;

// Spans only, so it can sit inside a <button>. `value` is 0..1 (clamped). `tone` picks the arc colour: sessions | sets | volume.
export function RingGauge({ value, tone, label, children }) {
  const r = (RING_SIZE - RING_STROKE) / 2;
  const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, value || 0));
  return (
    <span className={`ring ring--${tone}`}>
      <span className="ring-dial">
        <svg viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} aria-hidden="true">
          <circle className="ring-track" cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={r} strokeWidth={RING_STROKE} />
          {frac > 0 && (
            <circle
              className="ring-arc"
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={r}
              strokeWidth={RING_STROKE}
              strokeDasharray={c}
              strokeDashoffset={c * (1 - frac)}
              transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
            />
          )}
        </svg>
        <span className="ring-value">{children}</span>
      </span>
      <span className="ring-label">
        {label}
        <span className="chevron" aria-hidden="true">›</span>
      </span>
    </span>
  );
}

// Arrow + "last time" line under a metric. Higher is better.
export function Trend({ current, previous, format, prefix = "Förra" }) {
  if (previous == null) return null;
  const dir = current > previous ? "up" : current < previous ? "down" : "flat";
  return (
    <span className="trend">
      {dir !== "flat" && (
        <span className={`trend-arrow trend-arrow--${dir}`} aria-hidden="true">
          {dir === "up" ? "▲" : "▼"}
        </span>
      )}
      {prefix} {format(previous)}
    </span>
  );
}

// Label left, big value right, optional comparison under the value.
export function MetricRow({ label, value, unit, trend }) {
  return (
    <div className="metric-row">
      <span className="metric-label">{label}</span>
      <span className="metric-figure">
        <span className="metric-value">
          {value}
          {unit && <span className="metric-unit">{unit}</span>}
        </span>
        {trend}
      </span>
    </div>
  );
}
