'use client';

import type { CSSProperties } from 'react';

export interface SgrSegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

interface SgrSegmentedControlProps<T extends string | number> {
  id?: string;
  options: readonly SgrSegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
  roleKind?: 'radiogroup' | 'tablist' | 'group';
}

export function SgrSegmentedControl<T extends string | number>({
  id,
  options,
  value,
  onChange,
  ariaLabel,
  className = 'sgr-segmented sgr-segmented-sm',
  roleKind = 'group',
}: SgrSegmentedControlProps<T>) {
  const index = Math.max(
    0,
    options.findIndex((item) => item.value === value)
  );
  const itemRole = roleKind === 'tablist' ? 'tab' : roleKind === 'radiogroup' ? 'radio' : undefined;

  return (
    <div
      id={id}
      className={className}
      role={roleKind}
      aria-label={ariaLabel}
      style={{ '--sgr-n': options.length, '--sgr-index': index } as CSSProperties}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            role={itemRole}
            data-value={String(opt.value)}
            aria-selected={roleKind === 'tablist' ? active : undefined}
            aria-checked={roleKind === 'radiogroup' ? active : undefined}
            aria-pressed={roleKind === 'group' ? active : undefined}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
