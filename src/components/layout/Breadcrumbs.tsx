import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      {items.map((item, idx) => (
        <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          {idx > 0 && <ChevronRight size={14} strokeWidth={1.5} aria-hidden="true" />}
          {item.to ? <Link to={item.to}>{item.label}</Link> : <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}
