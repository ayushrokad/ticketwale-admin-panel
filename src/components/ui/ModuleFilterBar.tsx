import { useEffect, useMemo, useRef, useState } from 'react';
import { AppliedFilterChip } from './AppliedFilterChip';
import { FilterButton } from './FilterButton';
import { FilterDrawer } from './FilterDrawer';
import { FormField } from './FormField';
import { DatePicker } from './controls/DatePicker';
import { SearchField } from './controls/SearchField';
import { SelectField } from './controls/SelectField';
import { TextField } from './controls/TextField';

export interface FilterSelectOption {
  value: string;
  label: string;
}

export interface ModuleFilterField {
  key: string;
  label: string;
  type: 'select' | 'text' | 'search' | 'date';
  options?: FilterSelectOption[];
  placeholder?: string;
}

interface ModuleFilterBarProps {
  fields: ModuleFilterField[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onReset: () => void;
  title?: string;
  subtitle?: string;
}

function defaultFieldValue(field: ModuleFilterField): string {
  if (field.type === 'select') {
    const hasAll = field.options?.some((o) => o.value === 'all');
    if (hasAll) return 'all';
    return field.options?.[0]?.value ?? '';
  }
  return '';
}

export function ModuleFilterBar({
  fields,
  values,
  onChange,
  onReset,
  title = 'Filter Records',
  subtitle = 'Configure filters below and select Apply Filters to update the view.',
}: ModuleFilterBarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draft, setDraftState] = useState<Record<string, string>>(values);
  const draftRef = useRef<Record<string, string>>(values);

  const setDraft = (
    updater:
      | Record<string, string>
      | ((prev: Record<string, string>) => Record<string, string>),
  ) => {
    const next = typeof updater === 'function' ? updater(draftRef.current) : updater;
    draftRef.current = next;
    setDraftState(next);
  };

  useEffect(() => {
    if (drawerOpen) {
      draftRef.current = values;
      setDraftState(values);
    }
  }, [drawerOpen, values]);

  const activeEntries = useMemo(() => {
    const items: Array<{ field: ModuleFilterField; rawValue: string; displayValue: string }> = [];
    for (const field of fields) {
      const val = values[field.key] ?? '';
      const def = defaultFieldValue(field);
      if (val !== '' && val !== def) {
        const optionLabel =
          field.type === 'select'
            ? field.options?.find((o) => o.value === val)?.label ?? val
            : val;
        items.push({ field, rawValue: val, displayValue: optionLabel });
      }
    }
    return items;
  }, [fields, values]);

  const draftActiveCount = useMemo(() => {
    let count = 0;
    for (const field of fields) {
      const val = draft[field.key] ?? '';
      const def = defaultFieldValue(field);
      if (val !== '' && val !== def) count += 1;
    }
    return count;
  }, [draft, fields]);

  const summaryText =
    activeEntries.length === 0
      ? 'Showing all matching records'
      : activeEntries.map((e) => `${e.field.label}: ${e.displayValue}`).join(' · ');

  const handleApply = () => {
    const latest = draftRef.current;
    for (const field of fields) {
      const nextVal = latest[field.key] ?? defaultFieldValue(field);
      const currVal = values[field.key] ?? '';
      if (nextVal !== currVal) {
        onChange(field.key, nextVal);
      }
    }
    setDrawerOpen(false);
  };

  const handleResetDraft = () => {
    const clean: Record<string, string> = {};
    for (const field of fields) {
      clean[field.key] = defaultFieldValue(field);
    }
    setDraft(clean);
  };

  return (
    <section aria-label="Module filters" className="filter-toolbar">
      <div className="filter-toolbar-row">
        <div className="filter-toolbar-left">
          <FilterButton
            activeCount={activeEntries.length}
            expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          />
          <span className="filter-summary-text">{summaryText}</span>
        </div>

        {activeEntries.length > 0 ? (
          <div className="filter-toolbar-right">
            <button type="button" className="filter-clear-link" onClick={onReset}>
              Clear all
            </button>
          </div>
        ) : null}
      </div>

      {activeEntries.length > 0 ? (
        <div className="filter-applied-strip">
          {activeEntries.map((item) => (
            <AppliedFilterChip
              key={item.field.key}
              label={item.field.label}
              value={item.displayValue}
              onRemove={() => onChange(item.field.key, defaultFieldValue(item.field))}
            />
          ))}
        </div>
      ) : null}

      <FilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onApply={handleApply}
        onReset={handleResetDraft}
        title={title}
        subtitle={subtitle}
        activeCount={draftActiveCount}
      >
        <div className="filter-drawer-section">
          <h3 className="filter-drawer-section-title">Filter Criteria</h3>
          {fields.map((field) => {
            const val = draft[field.key] ?? defaultFieldValue(field);
            if (field.type === 'select') {
              const sanitizedOptions = (field.options ?? []).map((opt) => ({
                value: opt.value,
                label: opt.label.replace(/\s*\(0\)\s*$/, ''),
              }));
              return (
                <FormField key={field.key} id={`mf-${field.key}`} label={field.label}>
                  <SelectField
                    id={`mf-${field.key}`}
                    value={val}
                    options={sanitizedOptions}
                    onChange={(nextVal) =>
                      setDraft((prev) => ({ ...prev, [field.key]: nextVal }))
                    }
                  />
                </FormField>
              );
            }
            if (field.type === 'date') {
              return (
                <FormField key={field.key} id={`mf-${field.key}`} label={field.label}>
                  <DatePicker
                    id={`mf-${field.key}`}
                    value={val}
                    placeholder={field.placeholder ?? 'Select date'}
                    onChange={(nextVal) =>
                      setDraft((prev) => ({ ...prev, [field.key]: nextVal }))
                    }
                  />
                </FormField>
              );
            }
            if (field.type === 'text') {
              return (
                <FormField key={field.key} id={`mf-${field.key}`} label={field.label}>
                  <TextField
                    id={`mf-${field.key}`}
                    clearable
                    value={val}
                    placeholder={field.placeholder ?? `Filter by ${field.label.toLowerCase()}...`}
                    onChange={(nextVal) =>
                      setDraft((prev) => ({ ...prev, [field.key]: nextVal }))
                    }
                  />
                </FormField>
              );
            }
            return (
              <FormField key={field.key} id={`mf-${field.key}`} label={field.label}>
                <SearchField
                  id={`mf-${field.key}`}
                  value={val}
                  placeholder={field.placeholder ?? `Filter by ${field.label.toLowerCase()}...`}
                  onChange={(nextVal) =>
                    setDraft((prev) => ({ ...prev, [field.key]: nextVal }))
                  }
                />
              </FormField>
            );
          })}
        </div>
      </FilterDrawer>
    </section>
  );
}
