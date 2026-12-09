import { KpiCard } from '@/components/ui/KpiCard';
import type { KpiValueItem } from '@/types/dashboard';

export function ExecutiveKpiSection({
  primaryKpis,
  secondaryKpis,
  filterQueryString,
  onOpenDefinition,
}: {
  primaryKpis: KpiValueItem[];
  secondaryKpis: KpiValueItem[];
  filterQueryString: string;
  onOpenDefinition: (metricSpecId: string) => void;
}) {
  return (
    <>
      <section aria-label="Primary Executive KPIs">
        <div className="kpi-grid-4">
          {primaryKpis.map((kpi) => (
            <KpiCard
              key={kpi.id}
              item={kpi}
              filterQueryString={filterQueryString}
              onOpenDefinition={onOpenDefinition}
            />
          ))}
        </div>
      </section>

      <section className="kpi-secondary-section" aria-label="Platform Ecosystem KPIs">
        <div className="kpi-secondary-header">
          <h2 className="type-headline">Platform Ecosystem</h2>
          <span className="type-footnote">Organizer &amp; customer health across Ticketwale</span>
        </div>
        <div className="kpi-grid-4">
          {secondaryKpis.map((kpi) => (
            <KpiCard
              key={kpi.id}
              item={kpi}
              compact
              filterQueryString={filterQueryString}
              onOpenDefinition={onOpenDefinition}
            />
          ))}
        </div>
      </section>
    </>
  );
}
