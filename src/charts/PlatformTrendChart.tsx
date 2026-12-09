import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '../components/ui/chart';
import type { CurrencyCode, FinancialSeriesPoint } from '../types/dashboard';
import { formatCurrency, formatNumber } from '../utils/formatters';

export type TrendMetricKey = 'gmv' | 'bookings' | 'ticketsSold';

interface PlatformTrendChartProps {
  points: FinancialSeriesPoint[];
  metric: TrendMetricKey;
  currency: CurrencyCode;
}

const METRIC_META: Record<
  TrendMetricKey,
  { label: string; color: string; ariaDesc: string }
> = {
  gmv: {
    label: 'GMV',
    color: 'var(--chart-gmv)',
    ariaDesc: 'Gross Merchandise Value trend over time',
  },
  bookings: {
    label: 'Bookings',
    color: 'var(--chart-collected)',
    ariaDesc: 'Confirmed bookings volume trend over time',
  },
  ticketsSold: {
    label: 'Tickets Sold',
    color: 'var(--chart-revenue)',
    ariaDesc: 'Tickets sold volume trend over time',
  },
};

export function PlatformTrendChart({
  points,
  metric,
  currency,
}: PlatformTrendChartProps) {
  const validPoints = points.filter((p) => {
    const val = p[metric];
    return val !== null && val !== undefined && Number.isFinite(val);
  });

  if (validPoints.length === 0) return null;

  const meta = METRIC_META[metric];
  const chartConfig: ChartConfig = {
    [metric]: {
      label: meta.label,
      color: meta.color,
    },
  };

  const formatMetric = (val: number, compact = false) =>
    metric === 'gmv' ? formatCurrency(val, currency, compact) : formatNumber(val);

  return (
    <div style={{ width: '100%' }} role="img" aria-label={meta.ariaDesc}>
      <ChartContainer config={chartConfig} minHeight={350}>
        <LineChart data={validPoints} margin={{ top: 12, right: 16, left: 8, bottom: 4 }}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: 'var(--separator)' }}
            tick={{ fill: 'var(--chart-axis-text)', fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={64}
            tick={{ fill: 'var(--chart-axis-text)', fontSize: 12 }}
            tickFormatter={(val: number) => formatMetric(val, true)}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                valueFormatter={(val) => formatMetric(Number(val), false)}
              />
            }
          />
          <Line
            type="monotone"
            dataKey={metric}
            stroke={meta.color}
            strokeWidth={2.5}
            isAnimationActive={false}
            dot={{ r: 3.5, fill: meta.color, strokeWidth: 0 }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ChartContainer>
    </div>
  );
}
