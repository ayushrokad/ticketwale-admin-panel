import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';
import { SelectField } from './controls/SelectField';

interface PaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
  pageSizeOptions?: number[];
}

export function Pagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  return (
    <div className="table-pagination" role="navigation" aria-label="Table pagination">
      <span className="type-footnote tabular">
        Showing {start}–{end} of {totalItems} records
      </span>

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
        <div className="type-footnote" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <span>Rows</span>
          <div style={{ width: 84 }}>
            <SelectField
              compact
              searchable={false}
              align="right"
              ariaLabel="Rows per page"
              value={String(pageSize)}
              options={pageSizeOptions.map((opt) => ({ value: String(opt), label: String(opt) }))}
              onChange={(val) => {
                onPageSizeChange(Number(val));
                onPageChange(1);
              }}
            />
          </div>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)' }}>
          <Button
            variant="tertiary"
            iconOnly
            aria-label="Previous page"
            tooltip="Previous"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            <ChevronLeft size={16} strokeWidth={1.5} aria-hidden="true" />
          </Button>
          <span className="type-footnote tabular" style={{ padding: '0 var(--space-2)' }}>
            Page {safePage} / {totalPages}
          </span>
          <Button
            variant="tertiary"
            iconOnly
            aria-label="Next page"
            tooltip="Next"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
