'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { SgrPortalPopover } from '@/components/studio/SgrPortalPopover';

interface SgrDatePickerProps {
  id?: string;
  value: string;
  onChange: (isoDate: string) => void;
  ariaLabel: string;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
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
] as const;

function parseIsoParts(iso: string): { year: number; month: number; day: number } {
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    return {
      year: Number(match[1]),
      month: Math.min(11, Math.max(0, Number(match[2]) - 1)),
      day: Number(match[3]),
    };
  }
  return { year: 2026, month: 11, day: 9 };
}

function getBrowserTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function SgrDatePicker({ id, value, onChange, ariaLabel }: SgrDatePickerProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const parsed = useMemo(() => parseIsoParts(value), [value]);
  const [open, setOpen] = useState(false);
  const [todayIso, setTodayIso] = useState<string>('');
  const [viewMonth, setViewMonth] = useState<{ year: number; month: number }>({
    year: parsed.year,
    month: parsed.month,
  });

  useEffect(() => {
    queueMicrotask(() => setTodayIso(getBrowserTodayIso()));
  }, []);

  const handleOpenToggle = () => {
    if (!open) {
      setViewMonth({ year: parsed.year, month: parsed.month });
    }
    setOpen((v) => !v);
  };

  const cells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(viewMonth.year, viewMonth.month, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewMonth.year, viewMonth.month + 1, 0)).getUTCDate();
    const prevDays = new Date(Date.UTC(viewMonth.year, viewMonth.month, 0)).getUTCDate();
    const grid: Array<{ day: number; monthOffset: -1 | 0 | 1; iso: string }> = [];

    for (let i = firstWeekday - 1; i >= 0; i--) {
      const d = prevDays - i;
      const m = viewMonth.month === 0 ? 11 : viewMonth.month - 1;
      const y = viewMonth.month === 0 ? viewMonth.year - 1 : viewMonth.year;
      grid.push({ day: d, monthOffset: -1, iso: toIsoDate(y, m, d) });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      grid.push({ day: d, monthOffset: 0, iso: toIsoDate(viewMonth.year, viewMonth.month, d) });
    }
    const rem = (7 - (grid.length % 7)) % 7;
    for (let d = 1; d <= rem; d++) {
      const m = viewMonth.month === 11 ? 0 : viewMonth.month + 1;
      const y = viewMonth.month === 11 ? viewMonth.year + 1 : viewMonth.year;
      grid.push({ day: d, monthOffset: 1, iso: toIsoDate(y, m, d) });
    }
    return grid;
  }, [viewMonth]);

  const stepMonth = (delta: -1 | 1) => {
    setViewMonth((prev) => {
      const total = prev.year * 12 + prev.month + delta;
      return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 };
    });
  };

  const displayLabel = `${MONTHS[parsed.month].slice(0, 3)} ${parsed.day}, ${parsed.year}`;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`sgr-select-trigger${open ? ' open' : ''}`}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={handleOpenToggle}
      >
        <span className="sgr-select-text">{displayLabel}</span>
        <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true">
          <rect
            x="1.75"
            y="2.75"
            width="10.5"
            height="9.5"
            rx="2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
          />
          <path
            d="M4.5 1.5v2M9.5 1.5v2M2 5.75h10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <SgrPortalPopover open={open} anchorRef={triggerRef} onClose={() => setOpen(false)} width={264}>
        <div className="sgr-cal" role="dialog" aria-label={ariaLabel}>
          <div className="sgr-cal-head">
            <button
              type="button"
              className="sgr-stepper-btn"
              aria-label="Previous month"
              onClick={() => stepMonth(-1)}
            >
              ‹
            </button>
            <strong className="sgr-cal-title">
              {MONTHS[viewMonth.month]} {viewMonth.year}
            </strong>
            <button
              type="button"
              className="sgr-stepper-btn"
              aria-label="Next month"
              onClick={() => stepMonth(1)}
            >
              ›
            </button>
          </div>

          <div className="sgr-cal-weekdays">
            {WEEKDAYS.map((wd) => (
              <span key={wd}>{wd}</span>
            ))}
          </div>

          <div className="sgr-cal-grid">
            {cells.map((cell) => {
              const selected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  className={[
                    'sgr-cal-day',
                    cell.monthOffset !== 0 ? 'outside' : '',
                    selected ? 'selected' : '',
                    isToday ? 'today' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-pressed={selected}
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="sgr-cal-foot">
            <button
              type="button"
              className="sgr-pill-btn"
              onClick={() => {
                const nowIso = todayIso || getBrowserTodayIso();
                onChange(nowIso);
                setOpen(false);
              }}
            >
              Today
            </button>
            <span className="sgr-file-sub">{value}</span>
          </div>
        </div>
      </SgrPortalPopover>
    </>
  );
}
