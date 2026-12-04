import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Button } from '../Button';
import { buildMonthGrid, formatDisplayDate, formatIsoDate, parseIsoDate } from './DatePicker';

export interface DateRangePreset {
  label: string;
  startDate: string;
  endDate: string;
}

export interface DateRangeValue {
  startDate: string;
  endDate: string;
}

export interface DateRangePickerProps {
  id?: string;
  startDate: string;
  endDate: string;
  onChange: (next: DateRangeValue) => void;
  presets?: DateRangePreset[];
  minDate?: string;
  maxDate?: string;
  placeholder?: string;
  disabled?: boolean;
  align?: 'left' | 'right';
  ariaLabel?: string;
  className?: string;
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

export function DateRangePicker({
  id,
  startDate,
  endDate,
  onChange,
  presets,
  minDate,
  maxDate,
  placeholder = 'Select date range',
  disabled = false,
  align = 'left',
  ariaLabel,
  className = '',
}: DateRangePickerProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [pickingEnd, setPickingEnd] = useState(false);

  const todayIso = useMemo(() => formatIsoDate(new Date()), []);
  const anchor = parseIsoDate(startDate) ?? parseIsoDate(endDate) ?? new Date();
  const [viewYear, setViewYear] = useState(anchor.getFullYear());
  const [viewMonth, setViewMonth] = useState(anchor.getMonth());

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
        setPickingEnd(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setPickingEnd(false);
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

  const handleDayClick = (iso: string) => {
    if (!pickingEnd || !startDate) {
      onChange({ startDate: iso, endDate: iso });
      setPickingEnd(true);
      return;
    }
    if (iso < startDate) {
      onChange({ startDate: iso, endDate: startDate });
    } else {
      onChange({ startDate, endDate: iso });
    }
    setPickingEnd(false);
  };

  const defaultPresets = useMemo<DateRangePreset[]>(() => {
    if (presets) return presets;
    const now = new Date();
    const d7 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    const d30 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    return [
      { label: 'Last 7d', startDate: formatIsoDate(d7), endDate: todayIso },
      { label: 'Last 30d', startDate: formatIsoDate(d30), endDate: todayIso },
      { label: 'This month', startDate: formatIsoDate(monthStart), endDate: todayIso },
    ];
  }, [presets, todayIso]);

  const labelText =
    startDate && endDate
      ? `${formatDisplayDate(startDate)} — ${formatDisplayDate(endDate)}`
      : startDate
        ? `From ${formatDisplayDate(startDate)}`
        : endDate
          ? `Until ${formatDisplayDate(endDate)}`
          : '';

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
        className={`tw-ctrl-box ${open ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''}`.trim()}
      >
        <span className="tw-ctrl-affix">
          <CalendarIcon size={14} aria-hidden="true" />
        </span>
        <span className={`tw-ctrl-value ${!labelText ? 'is-placeholder' : ''}`.trim()}>
          {labelText || placeholder}
        </span>
        {(startDate || endDate) && !disabled ? (
          <span
            role="button"
            tabIndex={0}
            aria-label="Clear date range"
            className="tw-ctrl-clear-btn"
            onClick={(e) => {
              e.stopPropagation();
              onChange({ startDate: '', endDate: '' });
              setPickingEnd(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                onChange({ startDate: '', endDate: '' });
                setPickingEnd(false);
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
          aria-label="Select date range"
          className={`tw-ctrl-popover range-popover ${align === 'right' ? 'align-right' : ''}`.trim()}
        >
          <div className="tw-cal-presets">
            {defaultPresets.map((preset) => {
              const active = startDate === preset.startDate && endDate === preset.endDate;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    onChange({ startDate: preset.startDate, endDate: preset.endDate });
                    setPickingEnd(false);
                  }}
                  className={`tw-cal-preset-btn ${active ? 'is-active' : ''}`.trim()}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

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
              const isStart = cell.iso === startDate;
              const isEnd = cell.iso === endDate;
              const selected = isStart || isEnd;
              const inRange = Boolean(startDate && endDate && cell.iso > startDate && cell.iso < endDate);
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={Boolean(outOfRange)}
                  onClick={() => handleDayClick(cell.iso)}
                  className={`tw-cal-day ${!cell.inMonth ? 'is-muted' : ''} ${isToday ? 'is-today' : ''} ${inRange ? 'is-in-range' : ''} ${selected ? 'is-selected' : ''}`.trim()}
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
                onChange({ startDate: '', endDate: '' });
                setPickingEnd(false);
              }}
            >
              Clear
            </button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setOpen(false);
                setPickingEnd(false);
              }}
            >
              Done
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
