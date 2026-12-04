import * as React from 'react';
import * as RechartsPrimitive from 'recharts';

export type ChartConfig = {
  [k in string]: {
    label?: React.ReactNode;
    icon?: React.ComponentType;
    color?: string;
  };
};

interface ChartContextProps {
  config: ChartConfig;
}

const ChartContext = React.createContext<ChartContextProps | null>(null);

export function useChart() {
  const context = React.useContext(ChartContext);
  if (!context) {
    throw new Error('useChart must be used within a <ChartContainer />');
  }
  return context;
}

export interface ChartContainerProps extends React.ComponentProps<'div'> {
  config: ChartConfig;
  children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>['children'];
  minHeight?: number;
}

export function ChartContainer({
  id,
  className = '',
  children,
  config,
  minHeight = 240,
  style,
  ...props
}: ChartContainerProps) {
  const uniqueId = React.useId();
  const chartId = `chart-${id || uniqueId.replace(/:/g, '')}`;

  const colorVars = Object.entries(config).reduce<Record<string, string>>((acc, [key, item]) => {
    if (item.color) {
      acc[`--color-${key}`] = item.color;
    }
    return acc;
  }, {});

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-slot="chart"
        data-chart={chartId}
        className={`tw-chart-container ${className}`.trim()}
        style={{ minHeight, width: '100%', ...colorVars, ...style } as React.CSSProperties}
        {...props}
      >
        <RechartsPrimitive.ResponsiveContainer
          width="100%"
          height={minHeight}
          initialDimension={{ width: 560, height: minHeight }}
        >
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

export const ChartTooltip = RechartsPrimitive.Tooltip;

export interface ChartTooltipContentProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    dataKey?: string | number;
    value?: number | string;
    color?: string;
    payload?: Record<string, unknown>;
  }>;
  label?: React.ReactNode;
  hideLabel?: boolean;
  hideIndicator?: boolean;
  valueFormatter?: (value: number | string, name: string) => string;
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  hideLabel = false,
  hideIndicator = false,
  valueFormatter,
}: ChartTooltipContentProps) {
  const { config } = useChart();

  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div
      className="surface-raised"
      style={{
        minWidth: 168,
        padding: 'var(--space-2) var(--space-3)',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-md)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      {!hideLabel && label ? (
        <div
          className="type-caption"
          style={{
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginBottom: 'var(--space-1)',
          }}
        >
          {label}
        </div>
      ) : null}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {payload.map((entry, idx) => {
          const key = String(entry.dataKey ?? entry.name ?? idx);
          const itemCfg = config[key];
          const displayLabel = itemCfg?.label ?? entry.name ?? key;
          const color = itemCfg?.color ?? entry.color ?? 'var(--chart-gmv)';
          const formattedValue = valueFormatter
            ? valueFormatter(entry.value ?? 0, String(displayLabel))
            : String(entry.value ?? '');

          return (
            <div
              key={key}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--space-3)',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {!hideIndicator && (
                  <span
                    aria-hidden="true"
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 2,
                      backgroundColor: color,
                      flexShrink: 0,
                    }}
                  />
                )}
                <span className="type-footnote" style={{ color: 'var(--text-secondary)' }}>
                  {displayLabel}
                </span>
              </span>
              <span
                className="type-footnote tabular"
                style={{ fontWeight: 600, color: 'var(--text-primary)' }}
              >
                {formattedValue}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const ChartLegend = RechartsPrimitive.Legend;

export interface ChartLegendContentProps {
  payload?: Array<{
    value?: string;
    dataKey?: string | number;
    color?: string;
  }>;
}

export function ChartLegendContent({ payload }: ChartLegendContentProps) {
  const { config } = useChart();

  if (!payload || payload.length === 0) return null;

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 'var(--space-4)',
        paddingTop: 'var(--space-2)',
      }}
    >
      {payload.map((entry, idx) => {
        const key = String(entry.dataKey ?? entry.value ?? idx);
        const itemCfg = config[key];
        const color = itemCfg?.color ?? entry.color ?? 'var(--chart-gmv)';
        return (
          <div
            key={key}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 10,
                height: 10,
                borderRadius: 2,
                backgroundColor: color,
              }}
            />
            <span className="type-footnote" style={{ color: 'var(--text-secondary)' }}>
              {itemCfg?.label ?? entry.value ?? key}
            </span>
          </div>
        );
      })}
    </div>
  );
}
