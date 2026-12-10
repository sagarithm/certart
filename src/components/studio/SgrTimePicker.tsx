'use client';

import { SgrSelect, type SgrSelectOption } from '@/components/studio/SgrSelect';

const HOUR_OPTIONS: readonly SgrSelectOption<string>[] = Array.from({ length: 24 }, (_, h) => {
  const val = String(h).padStart(2, '0');
  return { value: val, label: val };
});

const MINUTE_OPTIONS: readonly SgrSelectOption<string>[] = Array.from({ length: 12 }, (_, idx) => {
  const val = String(idx * 5).padStart(2, '0');
  return { value: val, label: val };
});

interface SgrTimePickerProps {
  id?: string;
  value: string;
  onChange: (time: string) => void;
}

export function SgrTimePicker({ id, value, onChange }: SgrTimePickerProps) {
  const [rawH = '14', rawM = '30'] = value.split(':');
  const hour = HOUR_OPTIONS.some((o) => o.value === rawH) ? rawH : '14';
  const roundedMin = String(Math.round(Number(rawM || 0) / 5) * 5 % 60).padStart(2, '0');
  const minute = MINUTE_OPTIONS.some((o) => o.value === roundedMin) ? roundedMin : '30';

  return (
    <div id={id} className="sgr-time-row" role="group" aria-label="Issue time">
      <SgrSelect
        value={hour}
        options={HOUR_OPTIONS}
        ariaLabel="Issue hour"
        onChange={(h) => onChange(`${h}:${minute}`)}
      />
      <span className="sgr-time-sep" aria-hidden="true">
        :
      </span>
      <SgrSelect
        value={minute}
        options={MINUTE_OPTIONS}
        ariaLabel="Issue minute"
        onChange={(m) => onChange(`${hour}:${m}`)}
      />
    </div>
  );
}
