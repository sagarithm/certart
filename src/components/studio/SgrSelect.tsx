'use client';

import { useId, useRef, useState } from 'react';
import { SgrPortalPopover } from '@/components/studio/SgrPortalPopover';

export interface SgrSelectOption<T extends string> {
  value: T;
  label: string;
}

interface SgrSelectProps<T extends string> {
  id?: string;
  value: T;
  options: readonly SgrSelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
}

export function SgrSelect<T extends string>({
  id,
  value,
  options,
  onChange,
  ariaLabel,
}: SgrSelectProps<T>) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const listboxId = useId();
  const activeOption = options.find((opt) => opt.value === value) ?? options[0];

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`sgr-select-trigger${open ? ' open' : ''}`}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="sgr-select-text">{activeOption?.label ?? value}</span>
        <svg
          className="sgr-select-chevron"
          width="11"
          height="11"
          viewBox="0 0 12 12"
          aria-hidden="true"
        >
          <path
            d="M3 4.5 6 7.5 9 4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <SgrPortalPopover open={open} anchorRef={triggerRef} onClose={() => setOpen(false)}>
        <div
          id={listboxId}
          className="sgr-select-menu"
          role="listbox"
          aria-label={ariaLabel}
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                className={`sgr-select-opt${selected ? ' selected' : ''}`}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                <span>{opt.label}</span>
                {selected && (
                  <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
                    <path
                      d="M2.5 6.2 5 8.7 9.5 3.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </SgrPortalPopover>
    </>
  );
}
