import type { SVGProps } from 'react';

interface SgrBrandMarkProps extends SVGProps<SVGSVGElement> {
  size?: number;
  variant?: 'accent' | 'mono';
  sparkColor?: string;
}

export function SgrBrandMark({
  size = 18,
  variant = 'accent',
  sparkColor = '#6F5FF2',
  ...rest
}: SgrBrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...rest}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M5 7a2 2 0 0 1 2-2h18a2 2 0 0 1 2 2v12.5a2 2 0 0 1-2 2h-4.5v-2.2H24.6V7.2H7.4v12.1h4.1v2.2H7a2 2 0 0 1-2-2V7Z"
        fill="currentColor"
      />
      <rect x="10.2" y="10" width="11.6" height="2" rx="1" fill="currentColor" />
      <rect x="12" y="13.8" width="8" height="1.6" rx="0.8" fill="currentColor" opacity="0.6" />
      <circle cx="16" cy="21" r="4.2" fill={variant === 'mono' ? 'currentColor' : sparkColor} />
      <path d="M13.8 24.4v3.6l2.2-1.2 2.2 1.2v-3.6h-4.4Z" fill="currentColor" />
    </svg>
  );
}
