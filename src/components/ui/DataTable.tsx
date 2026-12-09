import React, { useMemo, useRef, useState } from 'react';
import { ArrowDownUp, Columns3, Download, RefreshCw } from 'lucide-react';
import { type CollectionViewMode, useViewMode } from '../../hooks/useViewMode';
import { Button } from './Button';
import { Pagination } from './Pagination';
import { SmartPopover } from './SmartPopover';
import { EmptyState, ErrorState, UnavailableState } from './StateViews';
import { ViewModeToggle } from './ViewModeToggle';
import { Checkbox } from './controls/Checkbox';
import { SearchField } from './controls/SearchField';
import { SelectField } from './controls/SelectField';

export type TableDensity = 'standard' | 'compact' | 'comfortable';

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  minWidth?: number;
  defaultHidden?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  status?: 'ready' | 'empty' | 'unavailable' | 'error';
  unavailableReason?: string;
  errorMessage?: string;
  onRetry?: () => void;
  onRefresh?: () => void;
  lastUpdated?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (row: T) => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  searchPlaceholder?: string;
  enableColumnChooser?: boolean;
  enablePagination?: boolean;
  initialPageSize?: number;
  selectable?: boolean;
  selectedKeys?: string[];
  onSelectionChange?: (keys: string[]) => void;
  bulkActions?: React.ReactNode;
  onExport?: () => void;
  toolbarExtra?: React.ReactNode;
  density?: TableDensity;
  /** Unique scoped identifier for independent per-tab Table / Card view persistence */
  viewId?: string;
  defaultViewMode?: CollectionViewMode;
  cardColumns?: 2 | 3;
  renderCard?: (
    row: T,
    helpers: {
      selected: boolean;
      selectable: boolean;
      onToggleSelect: () => void;
    }
  ) => React.ReactNode;
}

/**
 * Universal Enterprise DataTable supporting:
 * - Always-visible column headers even when 0 rows / source unavailable
 * - Built-in search, sort, column visibility toggle, row selection, bulk bar, pagination, refresh & export
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  status = 'ready',
  unavailableReason = 'Data source unavailable. Connect live service to populate rows.',
  errorMessage = 'Unable to load records from the service.',
  onRetry,
  onRefresh,
  lastUpdated,
  emptyTitle = 'No matching records found',
  emptyDescription = 'No records match the active search or filter criteria.',
  onRowClick,
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Search table...',
  enableColumnChooser = false,
  enablePagination = false,
  initialPageSize = 10,
  selectable = false,
  selectedKeys = [],
  onSelectionChange,
  bulkActions,
  onExport,
  toolbarExtra,
  density: initialDensity = 'standard',
  viewId,
  defaultViewMode = 'table',
  cardColumns = 3,
  renderCard,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [density, setDensity] = useState<TableDensity>(initialDensity);
  const [viewMode, setViewMode] = useViewMode(viewId ?? '__default__', defaultViewMode);
  const hasCardView = Boolean(renderCard);
  const effectiveViewMode: CollectionViewMode = hasCardView ? viewMode : 'table';
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(
    () => new Set(columns.filter((c) => c.defaultHidden).map((c) => c.key))
  );
  const [chooserOpen, setChooserOpen] = useState(false);
  const columnsAnchorRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenCols.has(c.key)),
    [columns, hiddenCols]
  );

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return rows;
    const getter = col.sortValue;
    return [...rows].sort((a, b) => {
      const va = getter(a);
      const vb = getter(b);
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [rows, columns, sortKey, sortDir]);

  const pagedRows = useMemo(() => {
    if (!enablePagination) return sortedRows;
    const start = (page - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, enablePagination, page, pageSize]);

  if (status === 'error') {
    return <ErrorState title="Unable to load table records" message={errorMessage} onRetry={onRetry} />;
  }

  function handleSort(key: string) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  }

  function toggleColumn(key: string) {
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else if (visibleColumns.length > 1) next.add(key);
      return next;
    });
  }

  const allPageKeys = pagedRows.map((r) => rowKey(r));
  const selectedOnPageCount = allPageKeys.filter((k) => selectedKeys.includes(k)).length;
  const allSelectedOnPage = allPageKeys.length > 0 && selectedOnPageCount === allPageKeys.length;
  const someSelectedOnPage = selectedOnPageCount > 0 && !allSelectedOnPage;

  function toggleAllOnPage() {
    if (!onSelectionChange) return;
    if (allSelectedOnPage) {
      onSelectionChange(selectedKeys.filter((k) => !allPageKeys.includes(k)));
    } else {
      onSelectionChange([...new Set([...selectedKeys, ...allPageKeys])]);
    }
  }

  function toggleRow(k: string) {
    if (!onSelectionChange) return;
    if (selectedKeys.includes(k)) {
      onSelectionChange(selectedKeys.filter((id) => id !== k));
    } else {
      onSelectionChange([...selectedKeys, k]);
    }
  }

  const sortableColumns = useMemo(
    () => columns.filter((c) => Boolean(c.sortValue)),
    [columns]
  );

  const showToolbar = Boolean(
    hasCardView ||
      onSearchChange ||
      enableColumnChooser ||
      onExport ||
      onRefresh ||
      toolbarExtra ||
      (selectable && selectedKeys.length > 0)
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {showToolbar && (
        <div className="table-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap', flex: 1, minWidth: 0 }}>
            {onSearchChange && (
              <div style={{ minWidth: 200, flex: '1 1 220px', maxWidth: 340 }}>
                <SearchField
                  value={searchQuery ?? ''}
                  onChange={(next) => {
                    onSearchChange(next);
                    setPage(1);
                  }}
                  placeholder={searchPlaceholder}
                  ariaLabel={searchPlaceholder}
                />
              </div>
            )}
            {toolbarExtra}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap', position: 'relative' }}>
            {lastUpdated && (
              <span className="type-footnote tabular">Updated {lastUpdated}</span>
            )}
            {selectable && selectedKeys.length > 0 && bulkActions && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <span className="type-footnote tabular">{selectedKeys.length} selected</span>
                {bulkActions}
              </div>
            )}
            {onRefresh && (
              <Button size="sm" variant="tertiary" onClick={onRefresh} aria-label="Refresh table">
                <RefreshCw size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Refresh</span>
              </Button>
            )}
            {effectiveViewMode === 'card' && sortableColumns.length > 0 && (
              <div style={{ minWidth: 168 }}>
                <SelectField
                  compact
                  searchable={false}
                  ariaLabel="Sort records"
                  value={sortKey ?? '__none__'}
                  onChange={(next) => {
                    if (next === '__none__') {
                      setSortKey(null);
                    } else {
                      handleSort(next);
                    }
                  }}
                  options={[
                    { value: '__none__', label: 'Default order' },
                    ...sortableColumns.map((c) => ({
                      value: c.key,
                      label: `Sort: ${c.header}${sortKey === c.key ? (sortDir === 'asc' ? ' (Asc)' : ' (Desc)') : ''}`,
                    })),
                  ]}
                />
              </div>
            )}
            {effectiveViewMode === 'table' && enableColumnChooser && (
              <div style={{ position: 'relative' }}>
                <Button
                  variant="tertiary"
                  size="sm"
                  onClick={() => setDensity((d) => (d === 'standard' ? 'compact' : d === 'compact' ? 'comfortable' : 'standard'))}
                  aria-label={`Table density: ${density}`}
                >
                  <span>Density: {density === 'standard' ? 'Standard' : density === 'compact' ? 'Compact' : 'Comfortable'}</span>
                </Button>
              </div>
            )}

            {effectiveViewMode === 'table' && enableColumnChooser && (
              <div ref={columnsAnchorRef} style={{ position: 'relative' }}>
                <Button
                  size="sm"
                  variant="tertiary"
                  onClick={() => setChooserOpen((v) => !v)}
                  aria-expanded={chooserOpen}
                  aria-label="Toggle table columns"
                >
                  <Columns3 size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Columns</span>
                </Button>
                <SmartPopover
                  open={chooserOpen}
                  onOpenChange={setChooserOpen}
                  anchor={columnsAnchorRef}
                  align="right"
                  minWidth={210}
                  maxWidth={260}
                  maxHeight={320}
                  role="menu"
                  ariaLabel="Visible columns"
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', padding: 'var(--space-2) var(--space-3)' }}>
                    {columns.map((c) => (
                      <Checkbox
                        key={c.key}
                        checked={!hiddenCols.has(c.key)}
                        onChange={() => toggleColumn(c.key)}
                        label={<span className="type-footnote" style={{ color: 'var(--text-primary)' }}>{c.header}</span>}
                      />
                    ))}
                  </div>
                </SmartPopover>
              </div>
            )}
            {hasCardView && (
              <ViewModeToggle
                value={effectiveViewMode}
                onChange={setViewMode}
                ariaLabel={viewId ? `View mode for ${viewId}` : 'Record view mode'}
              />
            )}
            {onExport && (
              <Button size="sm" variant="secondary" onClick={onExport}>
                <Download size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Export CSV</span>
              </Button>
            )}
          </div>
        </div>
      )}

      {effectiveViewMode === 'card' && renderCard ? (
        status === 'unavailable' ? (
          <UnavailableState title="No records available" reason={unavailableReason} />
        ) : pagedRows.length === 0 ? (
          <EmptyState title={emptyTitle} description={emptyDescription} />
        ) : (
          <div className="tw-record-card-grid" data-cols={cardColumns}>
            {pagedRows.map((row) => {
              const key = rowKey(row);
              return (
                <React.Fragment key={key}>
                  {renderCard(row, {
                    selected: selectable && selectedKeys.includes(key),
                    selectable,
                    onToggleSelect: () => toggleRow(key),
                  })}
                </React.Fragment>
              );
            })}
          </div>
        )
      ) : (
        <div className="tw-table-wrap">
          <table className={`tw-table tw-table-sticky tw-density-${density}`}>
            <thead>
              <tr>
                {selectable && (
                  <th style={{ width: 42 }}>
                    <Checkbox
                      checked={allSelectedOnPage}
                      indeterminate={someSelectedOnPage}
                      onChange={toggleAllOnPage}
                      ariaLabel="Select all visible rows"
                    />
                  </th>
                )}
                {visibleColumns.map((col) => (
                  <th
                    key={col.key}
                    className={col.align === 'right' ? 'num' : undefined}
                    style={col.minWidth ? { minWidth: col.minWidth } : undefined}
                  >
                    {col.sortValue ? (
                      <button
                        type="button"
                        className="tw-sort-btn"
                        onClick={() => handleSort(col.key)}
                      >
                        <span>{col.header}</span>
                        <ArrowDownUp size={12} strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {status === 'unavailable' ? (
                <tr className="tw-row-placeholder">
                  <td colSpan={visibleColumns.length + (selectable ? 1 : 0)} style={{ padding: 'var(--space-5) var(--space-3)' }}>
                    <div className="table-empty-inline">
                      <div className="type-callout" style={{ color: 'var(--text-primary)' }}>No records available</div>
                      <div className="type-footnote" style={{ marginTop: 'var(--space-1)' }}>{unavailableReason}</div>
                    </div>
                  </td>
                </tr>
              ) : pagedRows.length === 0 ? (
                <tr className="tw-row-placeholder">
                  <td colSpan={visibleColumns.length + (selectable ? 1 : 0)} style={{ padding: 'var(--space-5) var(--space-3)' }}>
                    <div className="table-empty-inline">
                      <div className="type-callout" style={{ color: 'var(--text-primary)' }}>{emptyTitle}</div>
                      <div className="type-footnote" style={{ marginTop: 'var(--space-1)' }}>{emptyDescription}</div>
                    </div>
                  </td>
                </tr>
              ) : (
                pagedRows.map((row) => {
                  const key = rowKey(row);
                  const isClickable = Boolean(onRowClick);
                  const isSelected = selectable && selectedKeys.includes(key);
                  const rowClasses = [
                    isClickable ? 'tw-row-clickable' : '',
                    isSelected ? 'tw-row-selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <tr
                      key={key}
                      className={rowClasses || undefined}
                      tabIndex={isClickable ? 0 : undefined}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      onKeyDown={
                        onRowClick
                          ? (e) => {
                              if (
                                (e.key === 'Enter' || e.key === ' ') &&
                                !(e.target as HTMLElement).closest('button, a, input, [role="checkbox"]')
                              ) {
                                e.preventDefault();
                                onRowClick(row);
                              }
                            }
                          : undefined
                      }
                    >
                      {selectable && (
                        <td onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={selectedKeys.includes(key)}
                            onChange={() => toggleRow(key)}
                            ariaLabel={`Select row ${key}`}
                          />
                        </td>
                      )}
                      {visibleColumns.map((col) => (
                        <td key={col.key} className={col.align === 'right' ? 'num' : undefined}>
                          {col.render(row)}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {enablePagination && (
        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={sortedRows.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}
    </div>
  );
}
