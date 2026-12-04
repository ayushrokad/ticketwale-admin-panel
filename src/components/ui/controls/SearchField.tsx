import React, { useEffect, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';

export interface SearchFieldProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  compact?: boolean;
  loading?: boolean;
  debounceMs?: number;
  ariaLabel?: string;
  clearLabel?: string;
  autoFocus?: boolean;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  className?: string;
}

export function SearchField({
  id,
  value,
  onChange,
  placeholder = 'Search...',
  disabled = false,
  compact = false,
  loading = false,
  debounceMs = 0,
  ariaLabel,
  clearLabel = 'Clear search',
  autoFocus = false,
  onKeyDown,
  className = '',
}: SearchFieldProps) {
  const [innerValue, setInnerValue] = useState(value);

  useEffect(() => {
    setInnerValue(value);
  }, [value]);

  useEffect(() => {
    if (debounceMs <= 0) return;
    if (innerValue === value) return;
    const handle = setTimeout(() => {
      onChange(innerValue);
    }, debounceMs);
    return () => clearTimeout(handle);
  }, [debounceMs, innerValue, onChange, value]);

  const displayed = debounceMs > 0 ? innerValue : value;

  const handleInput = (next: string) => {
    if (debounceMs > 0) {
      setInnerValue(next);
    } else {
      onChange(next);
    }
  };

  const handleClear = () => {
    setInnerValue('');
    onChange('');
  };

  return (
    <div
      className={`tw-ctrl-box is-text ${compact ? 'is-compact' : ''} ${disabled ? 'is-disabled' : ''} ${className}`.trim()}
    >
      <span className="tw-ctrl-affix">
        <Search size={14} aria-hidden="true" />
      </span>
      <input
        id={id}
        type="search"
        className="tw-ctrl-input"
        value={displayed}
        onChange={(e) => handleInput(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-label={ariaLabel ?? placeholder}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && displayed) {
            e.preventDefault();
            handleClear();
            return;
          }
          onKeyDown?.(e);
        }}
      />
      {loading ? (
        <span className="tw-ctrl-affix" aria-label="Searching">
          <Loader2 size={13} aria-hidden="true" />
        </span>
      ) : null}
      {displayed.length > 0 && !disabled ? (
        <button
          type="button"
          className="tw-ctrl-clear-btn"
          aria-label={clearLabel}
          onClick={handleClear}
        >
          <X size={13} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
