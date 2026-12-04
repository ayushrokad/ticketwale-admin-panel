import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '../Button';
import { Checkbox } from './Checkbox';
import { SearchField } from './SearchField';
import type { SelectOption } from './SelectField';

export interface MultiSelectProps<T extends string = string> {
  id?: string;
  values: T[];
  options: SelectOption<T>[];
  onChange: (values: T[]) => void;
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  align?: 'left' | 'right';
  ariaLabel?: string;
  className?: string;
}

export function MultiSelect<T extends string = string>({
  id,
  values,
  options,
  onChange,
  placeholder = 'All options',
  emptyText = 'No options available',
  disabled = false,
  searchable,
  searchPlaceholder = 'Search...',
  align = 'left',
  ariaLabel,
  className = '',
}: MultiSelectProps<T>) {
  const autoId = useId();
  const listId = `${id ?? autoId}-multilist`;
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const hasOptions = options.length > 0;
  const isDisabled = disabled || !hasOptions;
  const enableSearch = searchable ?? options.length > 4;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setQuery('');
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const toggleValue = (val: T) => {
    if (values.includes(val)) {
      onChange(values.filter((v) => v !== val));
    } else {
      onChange([...values, val]);
    }
  };

  const selectAll = () => {
    onChange(options.filter((o) => !o.disabled).map((o) => o.value));
  };

  const clearAll = () => {
    onChange([]);
  };

  const summaryLabel = useMemo(() => {
    if (!hasOptions) return emptyText;
    if (values.length === 0) return placeholder;
    if (values.length === 1) {
      return options.find((o) => o.value === values[0])?.label ?? values[0];
    }
    const first = options.find((o) => o.value === values[0])?.label ?? values[0];
    return `${first} +${values.length - 1}`;
  }, [emptyText, hasOptions, options, placeholder, values]);

  return (
    <div ref={wrapRef} className={`tw-ctrl-wrap ${className}`.trim()}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        disabled={isDisabled}
        onClick={() => (!isDisabled ? setOpen((prev) => !prev) : undefined)}
        className={`tw-ctrl-box ${open ? 'is-open' : ''} ${isDisabled ? 'is-disabled' : ''}`.trim()}
      >
        <span className={`tw-ctrl-value ${values.length === 0 || !hasOptions ? 'is-placeholder' : ''}`.trim()}>
          {summaryLabel}
        </span>
        {values.length > 0 ? <span className="tw-ctrl-count-badge">{values.length}</span> : null}
        <ChevronDown size={14} aria-hidden="true" style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
      </button>

      {open ? (
        <div className={`tw-ctrl-popover full-width ${align === 'right' ? 'align-right' : ''}`.trim()}>
          {enableSearch ? (
            <div className="tw-ctrl-menu-search">
              <SearchField
                compact
                autoFocus
                value={query}
                onChange={setQuery}
                placeholder={searchPlaceholder}
                ariaLabel={searchPlaceholder}
              />
            </div>
          ) : null}

          <div id={listId} role="listbox" aria-multiselectable="true" className="tw-ctrl-option-list">
            {filteredOptions.length === 0 ? (
              <div className="tw-ctrl-empty-msg">No matching options</div>
            ) : (
              filteredOptions.map((option) => {
                const checked = values.includes(option.value);
                return (
                  <div
                    key={option.value}
                    className={`tw-ctrl-option ${checked ? 'is-selected' : ''}`.trim()}
                    style={{ paddingTop: '2px', paddingBottom: '2px' }}
                  >
                    <Checkbox
                      checked={checked}
                      disabled={option.disabled}
                      label={option.label}
                      onChange={() => toggleValue(option.value)}
                    />
                  </div>
                );
              })
            )}
          </div>

          <div className="tw-ctrl-option-footer">
            <div className="tw-flex-row tw-gap-2">
              <button type="button" className="filter-clear-link" onClick={selectAll}>
                Select all
              </button>
              <button type="button" className="filter-clear-link" onClick={clearAll}>
                Clear
              </button>
            </div>
            <Button size="sm" variant="secondary" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
