'use client';

export interface SgrStatusState {
  level: 'good' | 'warn' | 'bad';
  label: string;
  title: string;
}

interface SgrStatusBadgeProps {
  status: SgrStatusState;
}

export function SgrStatusBadge({ status }: SgrStatusBadgeProps) {
  return (
    <div className={`sgr-status ${status.level}`} id="sgr-status" title={status.title}>
      <span className="sgr-dot" aria-hidden="true" />
      <span id="sgr-statusText">{status.label}</span>
    </div>
  );
}
