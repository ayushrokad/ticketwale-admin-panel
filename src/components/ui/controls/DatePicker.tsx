import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';

export function parseIsoDate(iso: string): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return dt;
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export interface CalendarCell {
  iso: string;
  day: number;
  inMonth: boolean;
}

export function buildMonthGrid(year: number, month: number): CalendarCell[] {
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const start = new Date(year, month, 1 - startOffset);
  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    cells.push({
      iso: formatIsoDate(dt),
      day: dt.getDate(),
      inMonth: dt.getMonth() === month,
    });
  }
  return cells;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export interface DatePickerProps {
  id?: string;
  value: string;
  onChange: (isoDate: string) => void;
  placeholder?: string;
  minDate?: string;
  maxDate?: string;
  disabled?: boolean;
  clearable?: boolean;
  error?: boolean;
  align?: 'left' | 'right';
  ariaLabel?: string;
  className?: string;
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder = 'Select date',
  minDate,
  maxDate,
  disabled = false,
  clearable = true,
  error = false,
  align = 'left',
  ariaLabel,
  className = '',
}: DatePickerProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  const todayIso = useMemo(() => formatIsoDate(new Date()), []);
  const initialDate = parseIsoDate(value) ?? new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    const parsed = parseIsoDate(value);
    if (parsed) {
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth());
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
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

  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const stepMonth = (delta: number) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  const displayValue = formatDisplayDate(value);

  return (
    <div ref={wrapRef} className={`tw-ctrl-wrap ${className}`.trim()}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (!disabled ? setOpen((prev) => !prev) : undefined)}
        className={`tw-ctrl-box ${open ? 'is-open' : ''} ${error ? 'is-error' : ''} ${disabled ? 'is-disabled' : ''}`.trim()}
      >
        <span className="tw-ctrl-affix">
          <CalendarIcon size={14} aria-hidden="true" />
        </span>
        <span className={`tw-ctrl-value ${!displayValue ? 'is-placeholder' : ''}`.trim()}>
          {displayValue || placeholder}
        </span>
        {clearable && value && !disabled ? (
          <span
            role="button"
            tabIndex={0}
            aria-label="Clear date"
            className="tw-ctrl-clear-btn"
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                onChange('');
              }
            }}
          >
            <X size={13} aria-hidden="true" />
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Choose date"
          className={`tw-ctrl-popover calendar-popover ${align === 'right' ? 'align-right' : ''}`.trim()}
        >
          <div className="tw-cal-header">
            <button
              type="button"
              className="tw-cal-nav-btn"
              aria-label="Previous month"
              onClick={() => stepMonth(-1)}
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <span className="type-callout" style={{ fontWeight: 600 }}>
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              className="tw-cal-nav-btn"
              aria-label="Next month"
              onClick={() => stepMonth(1)}
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>

          <div className="tw-cal-grid">
            {WEEKDAYS.map((day) => (
              <div key={day} className="tw-cal-weekday">
                {day}
              </div>
            ))}
            {cells.map((cell) => {
              const outOfRange =
                (minDate && cell.iso < minDate) || (maxDate && cell.iso > maxDate);
              const selected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={Boolean(outOfRange)}
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`tw-cal-day ${!cell.inMonth ? 'is-muted' : ''} ${isToday ? 'is-today' : ''} ${selected ? 'is-selected' : ''}`.trim()}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="tw-ctrl-option-footer" style={{ padding: 'var(--space-2) 0 0' }}>
            <button
              type="button"
              className="filter-clear-link"
              onClick={() => {
                onChange(todayIso);
                setOpen(false);
              }}
            >
              Today
            </button>
            {clearable ? (
              <button
                type="button"
                className="filter-clear-link"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
