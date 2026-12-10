import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '../components/ui/chart';
import { StatusBadge } from '../components/ui/StatusBadge';
import type { BookingStatusSlice, CurrencyCode } from '../types/dashboard';
import { formatCurrency, formatNumber } from '../utils/formatters';

const STATUS_BAR_COLORS: Record<BookingStatusSlice['tone'], string> = {
  success: 'var(--status-success-dot)',
  warning: 'var(--chart-payable)',
  danger: 'var(--status-danger-dot)',
  neutral: 'var(--chart-axis-text)',
  info: 'var(--chart-collected)',
};

const BOOKING_CHART_CONFIG: ChartConfig = {
  count: {
    label: 'Bookings',
    color: 'var(--chart-collected)',
  },
};

export function BookingStatusBarChart({
  slices,
  currency,
  canSeeMoney = true,
}: {
  slices: BookingStatusSlice[];
  currency: CurrencyCode;
  canSeeMoney?: boolean;
}) {
  const total = Math.max(1, slices.reduce((a, s) => a + s.count, 0));
  const chartData = slices.map((s) => ({
    ...s,
    pct: Number(((s.count / total) * 100).toFixed(1)),
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <ChartContainer config={BOOKING_CHART_CONFIG} minHeight={190}>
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
            dataKey="status"
            width={132}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                valueFormatter={(val) => `${formatNumber(Number(val))} bookings`}
              />
            }
          />
          <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={18}>
            {chartData.map((s) => (
              <Cell key={s.status} fill={STATUS_BAR_COLORS[s.tone]} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        {chartData.map((s) => (
          <div
            key={s.status}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)', flexWrap: 'wrap' }}
          >
            <StatusBadge tone={s.tone} label={s.status} />
            <span className="type-footnote tabular" style={{ color: 'var(--text-primary)' }}>
              {formatNumber(s.count)} ({s.pct}%) · {canSeeMoney ? formatCurrency(s.value, currency, true) : '••••'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
