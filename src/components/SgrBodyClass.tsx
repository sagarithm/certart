'use client';

import { useEffect } from 'react';

interface SgrBodyClassProps {
  className: 'sgr-page-home' | 'sgr-page-studio' | 'sgr-page-faq';
}

export function SgrBodyClass({ className }: SgrBodyClassProps) {
  useEffect(() => {
    document.body.classList.add(className);
    return () => {
      document.body.classList.remove(className);
    };
  }, [className]);

  return null;
}
