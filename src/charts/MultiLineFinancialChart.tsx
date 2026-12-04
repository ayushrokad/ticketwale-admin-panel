import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '../components/ui/chart';
import type { CurrencyCode, FinancialSeriesPoint } from '../types/dashboard';
import { formatCurrency } from '../utils/formatters';

interface MultiLineFinancialChartProps {
  points: FinancialSeriesPoint[];
  currency: CurrencyCode;
}

const FINANCIAL_CHART_CONFIG: ChartConfig = {
  gmv: {
    label: 'GMV',
    color: 'var(--chart-gmv)',
  },
  platformCollectedCash: {
    label: 'Platform-Collected',
    color: 'var(--chart-collected)',
  },
  organizerCollectedValue: {
    label: 'Organizer-Collected',
    color: 'var(--chart-payable)',
  },
};

export function MultiLineFinancialChart({ points, currency }: MultiLineFinancialChartProps) {
  if (points.length === 0) return null;

  return (
    <div
      style={{ width: '100%' }}
      role="img"
      aria-label="Multi-series financial performance line chart comparing GMV, Platform-Collected Cash, and Organizer-Collected Value"
    >
      <ChartContainer config={FINANCIAL_CHART_CONFIG} minHeight={280}>
        <LineChart data={points} margin={{ top: 12, right: 16, left: 8, bottom: 4 }}>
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
            tickFormatter={(val: number) => formatCurrency(val, currency, true)}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                valueFormatter={(val) => formatCurrency(Number(val), currency, false)}
              />
            }
          />
          <ChartLegend content={<ChartLegendContent />} />
          <Line
            type="monotone"
            dataKey="gmv"
            stroke="var(--chart-gmv)"
            strokeWidth={2.5}
            dot={{ r: 3, fill: 'var(--chart-gmv)' }}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="platformCollectedCash"
            stroke="var(--chart-collected)"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={{ r: 3, fill: 'var(--chart-collected)' }}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="organizerCollectedValue"
            stroke="var(--chart-payable)"
            strokeWidth={2}
            dot={{ r: 3, fill: 'var(--chart-payable)' }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ChartContainer>
    </div>
  );
}
