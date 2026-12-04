import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { SearchField } from './SearchField';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface SelectFieldProps<T extends string = string> {
  id?: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  compact?: boolean;
  error?: boolean;
  align?: 'left' | 'right';
  ariaLabel?: string;
  className?: string;
}

export function SelectField<T extends string = string>({
  id,
  value,
  options,
  onChange,
  placeholder = 'Select option',
  emptyText = 'No options available',
  disabled = false,
  searchable,
  searchPlaceholder = 'Filter options...',
  compact = false,
  error = false,
  align = 'left',
  ariaLabel,
  className = '',
}: SelectFieldProps<T>) {
  const autoId = useId();
  const listId = `${id ?? autoId}-listbox`;
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const hasOptions = options.length > 0;
  const isDisabled = disabled || !hasOptions;
  const enableSearch = searchable ?? options.length > 6;

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.description && opt.description.toLowerCase().includes(q)),
    );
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

  const openMenu = () => {
    if (isDisabled) return;
    const currentIdx = Math.max(
      0,
      options.findIndex((o) => o.value === value && !o.disabled),
    );
    setActiveIndex(currentIdx);
    setQuery('');
    setOpen(true);
  };

  const handleSelect = (option: SelectOption<T>) => {
    if (option.disabled) return;
    onChange(option.value);
    setOpen(false);
    setQuery('');
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (isDisabled) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
      if (!open) {
        event.preventDefault();
        openMenu();
        return;
      }
    }
    if (!open) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => Math.min(filteredOptions.length - 1, prev + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(Math.max(0, filteredOptions.length - 1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = filteredOptions[activeIndex];
      if (target) handleSelect(target);
    }
  };

  const displayLabel = !hasOptions
    ? emptyText
    : selectedOption
      ? selectedOption.label
      : placeholder;

  return (
    <div ref={wrapRef} className={`tw-ctrl-wrap ${className}`.trim()}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        disabled={isDisabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        className={`tw-ctrl-box ${compact ? 'is-compact' : ''} ${open ? 'is-open' : ''} ${error ? 'is-error' : ''} ${isDisabled ? 'is-disabled' : ''}`.trim()}
      >
        <span className={`tw-ctrl-value ${!selectedOption || !hasOptions ? 'is-placeholder' : ''}`.trim()}>
          {displayLabel}
        </span>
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
                onChange={(val) => {
                  setQuery(val);
                  setActiveIndex(0);
                }}
                placeholder={searchPlaceholder}
                ariaLabel={searchPlaceholder}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    setActiveIndex((prev) => Math.min(filteredOptions.length - 1, prev + 1));
                  } else if (event.key === 'ArrowUp') {
                    event.preventDefault();
                    setActiveIndex((prev) => Math.max(0, prev - 1));
                  } else if (event.key === 'Enter') {
                    event.preventDefault();
                    const target = filteredOptions[activeIndex];
                    if (target) handleSelect(target);
                  }
                }}
              />
            </div>
          ) : null}

          <div id={listId} role="listbox" className="tw-ctrl-option-list">
            {filteredOptions.length === 0 ? (
              <div className="tw-ctrl-empty-msg">No matching options</div>
            ) : (
              filteredOptions.map((option, index) => {
                const isSelected = option.value === value;
                const isActive = index === activeIndex;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={option.disabled}
                    onClick={() => handleSelect(option)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`tw-ctrl-option ${isSelected ? 'is-selected' : ''} ${isActive ? 'is-active' : ''}`.trim()}
                  >
                    <span className="tw-flex-col" style={{ minWidth: 0 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {option.label}
                      </span>
                      {option.description ? (
                        <span className="type-caption" style={{ color: 'var(--text-tertiary)' }}>
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                    {isSelected ? <Check size={14} aria-hidden="true" style={{ flexShrink: 0 }} /> : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
