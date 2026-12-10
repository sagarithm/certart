'use client';

interface SgrRecipientStepperProps {
  index: number;
  total: number;
  name: string;
  onPrev: () => void;
  onNext: () => void;
}

export function SgrRecipientStepper({
  index,
  total,
  name,
  onPrev,
  onNext,
}: SgrRecipientStepperProps) {
  return (
    <div className="sgr-stepper" role="group" aria-label="Preview recipient navigation">
      <button
        type="button"
        className="sgr-stepper-btn"
        aria-label="Previous recipient"
        disabled={total <= 1}
        onClick={onPrev}
      >
        ‹
      </button>
      <span className="sgr-stepper-name">
        {total > 0 ? `${index + 1}/${total} · ${name}` : '0 / 0 · Empty'}
      </span>
      <button
        type="button"
        className="sgr-stepper-btn"
        aria-label="Next recipient"
        disabled={total <= 1}
        onClick={onNext}
      >
        ›
      </button>
    </div>
  );
}
