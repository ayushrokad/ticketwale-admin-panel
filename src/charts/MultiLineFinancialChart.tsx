import type { CurrencyCode, FinancialSeriesPoint } from '../types/dashboard';
import { formatCurrency } from '../utils/formatters';

interface MultiLineFinancialChartProps {
  points: FinancialSeriesPoint[];
  currency: CurrencyCode;
}

export function MultiLineFinancialChart({ points, currency }: MultiLineFinancialChartProps) {
  if (points.length === 0) return null;

  const maxVal = Math.max(
    1,
    ...points.flatMap((p) => [p.gmv, p.platformCollectedCash, p.organizerCollectedValue, p.platformRevenue ?? 0])
  );

  const left = 56;
  const right = 450;
  const top = 22;
  const bottom = 166;
  const width = right - left;
  const height = bottom - top;

  const xFor = (i: number) => left + (points.length === 1 ? width / 2 : (i / (points.length - 1)) * width);
  const yFor = (val: number) => bottom - (val / maxVal) * height;

  const gmvPts = points.map((p, i) => `${xFor(i).toFixed(1)},${yFor(p.gmv).toFixed(1)}`).join(' ');
  const platPts = points.map((p, i) => `${xFor(i).toFixed(1)},${yFor(p.platformCollectedCash).toFixed(1)}`).join(' ');
  const orgPts = points.map((p, i) => `${xFor(i).toFixed(1)},${yFor(p.organizerCollectedValue).toFixed(1)}`).join(' ');

  const last = points[points.length - 1];
  const yTicks = [0, 0.33, 0.66, 1].map((ratio) => ({
    val: maxVal * ratio,
    y: bottom - ratio * height,
  }));

  // Avoid label collision on right edge by staggering slightly if values are close
  const yGmvEnd = yFor(last.gmv);
  const yPlatEnd = Math.abs(yFor(last.platformCollectedCash) - yGmvEnd) < 16 ? yGmvEnd + 16 : yFor(last.platformCollectedCash);
  const yOrgEnd =
    Math.abs(yFor(last.organizerCollectedValue) - yPlatEnd) < 16
      ? yPlatEnd + 16
      : yFor(last.organizerCollectedValue);

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg
        viewBox="0 0 600 205"
        style={{ width: '100%', minWidth: 460, height: 'auto', display: 'block' }}
        role="img"
        aria-label="Multi-series financial performance line chart comparing GMV, Platform-Collected Cash, and Organizer-Collected Value"
      >
        {yTicks.map((t, idx) => (
          <g key={idx}>
            <line
              x1={left}
              y1={t.y}
              x2={right}
              y2={t.y}
              stroke={idx === 0 ? 'var(--separator)' : 'var(--chart-grid)'}
              strokeWidth="1"
            />
            <text
              x={left - 8}
              y={t.y + 4}
              textAnchor="end"
              fill="var(--chart-axis-text)"
              fontSize="12"
              className="tabular"
            >
              {formatCurrency(t.val, currency, true)}
            </text>
          </g>
        ))}

        {points.map((p, i) => (
          <text
            key={p.label}
            x={xFor(i)}
            y={bottom + 20}
            textAnchor="middle"
            fill="var(--chart-axis-text)"
            fontSize="12"
          >
            {p.label}
          </text>
        ))}

        {/* Total GMV: thick solid, no marker */}
        <polyline fill="none" stroke="var(--chart-gmv)" strokeWidth="2.6" points={gmvPts} />
        <text x={right + 10} y={yGmvEnd + 4} fill="var(--chart-gmv)" fontSize="12" fontWeight="600">
          GMV {formatCurrency(last.gmv, currency, true)}
        </text>

        {/* Platform-Collected Cash (Model A): dashed + square markers */}
        <polyline fill="none" stroke="var(--chart-collected)" strokeWidth="2" strokeDasharray="6 4" points={platPts} />
        {points.map((p, i) => (
          <rect
            key={`p-${p.label}`}
            x={xFor(i) - 3}
            y={yFor(p.platformCollectedCash) - 3}
            width="6"
            height="6"
            fill="var(--chart-collected)"
          />
        ))}
        <text x={right + 10} y={yPlatEnd + 4} fill="var(--chart-collected)" fontSize="12" fontWeight="600">
          Model A {formatCurrency(last.platformCollectedCash, currency, true)}
        </text>

        {/* Organizer-Collected Value (Model B): dotted + diamond markers */}
        <polyline fill="none" stroke="var(--chart-payable)" strokeWidth="2" strokeDasharray="2 3" points={orgPts} />
        {points.map((p, i) => {
          const cx = xFor(i);
          const cy = yFor(p.organizerCollectedValue);
          return (
            <polygon
              key={`o-${p.label}`}
              points={`${cx},${cy - 4} ${cx + 4},${cy} ${cx},${cy + 4} ${cx - 4},${cy}`}
              fill="var(--chart-payable)"
            />
          );
        })}
        <text x={right + 10} y={yOrgEnd + 4} fill="var(--chart-payable)" fontSize="12" fontWeight="600">
          Model B {formatCurrency(last.organizerCollectedValue, currency, true)}
        </text>
      </svg>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)', paddingTop: 'var(--space-2)' }}>
        <span className="type-footnote">Solid thick line: Total GMV</span>
        <span className="type-footnote">Dashed + squares: Platform-Collected Cash (Model A)</span>
        <span className="type-footnote">Dotted + diamonds: Organizer-Collected Value (Model B)</span>
        <span className="type-footnote" style={{ color: 'var(--status-warning-text)' }}>
          Platform Revenue series omitted: Pending Commission &amp; Fee Rules
        </span>
      </div>
    </div>
  );
}
