import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '../components/ui/chart';
import { formatNumber } from '../utils/formatters';

export interface RankedBarItem {
  label: string;
  secondaryLabel?: string;
  value: number;
  max: number;
  displayValue: string;
  alert?: boolean;
}

const RANKED_CHART_CONFIG: ChartConfig = {
  normalizedValue: {
    label: 'Value',
    color: 'var(--chart-collected)',
  },
};

export function RankedComparisonBars({ items }: { items: RankedBarItem[] }) {
  if (items.length === 0) return null;

  const chartData = items.map((item) => ({
    ...item,
    shortLabel: item.label.length > 22 ? `${item.label.slice(0, 20)}…` : item.label,
    normalizedValue: Math.max(0, item.value),
  }));

  const chartHeight = Math.max(170, items.length * 36);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <ChartContainer config={RANKED_CHART_CONFIG} minHeight={chartHeight}>
        <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
          <CartesianGrid horizontal={false} stroke="var(--chart-grid)" strokeDasharray="3 3" />
          <XAxis
            type="number"
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--chart-axis-text)', fontSize: 12 }}
            tickFormatter={(v: number) => formatNumber(v)}
          />
          <YAxis
            type="category"
            dataKey="shortLabel"
            width={150}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                valueFormatter={(val) => formatNumber(Number(val))}
              />
            }
          />
          <Bar dataKey="normalizedValue" radius={[0, 4, 4, 0]} barSize={16}>
            {chartData.map((item) => (
              <Cell
                key={item.label}
                fill={item.alert ? 'var(--status-danger-dot)' : 'var(--chart-collected)'}
              />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        {items.map((item) => (
          <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
              <span className="type-callout" style={{ color: 'var(--text-primary)' }}>
                {item.label}
                {item.secondaryLabel && (
                  <span className="type-footnote" style={{ marginLeft: 'var(--space-2)' }}>{item.secondaryLabel}</span>
                )}
              </span>
              <span
                className="type-footnote tabular"
                style={{ color: item.alert ? 'var(--status-danger-text)' : 'var(--text-primary)', fontWeight: 600 }}
              >
                {item.displayValue}
              </span>
            </div>
            {item.value < 0 && (
              <span className="type-footnote tabular" style={{ color: 'var(--status-danger-text)' }}>
                Inventory anomaly: {formatNumber(item.value)} remaining (preserved verbatim)
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
