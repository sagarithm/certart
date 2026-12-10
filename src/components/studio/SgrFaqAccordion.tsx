'use client';

import { useState } from 'react';
import { CERT_FAQS } from '@/data/showcase';

interface SgrFaqAccordionProps {
  defaultOpen?: number | null;
}

export function SgrFaqAccordion({ defaultOpen = null }: SgrFaqAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(defaultOpen);

  return (
    <section className="sgr-faq" aria-labelledby="sgr-faq-title">
      <h2 id="sgr-faq-title" className="sgr-sr-only">
        Frequently asked questions
      </h2>
      <div className="sgr-faq-list">
        {CERT_FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.question} className={`sgr-faq-item${isOpen ? ' open' : ''}`}>
              <h3 className="sgr-faq-question">
                <button
                  type="button"
                  id={`sgr-faq-q-${idx}`}
                  aria-expanded={isOpen}
                  aria-controls={`sgr-faq-a-${idx}`}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                >
                  <span>{item.question}</span>
                  <i className="sgr-faq-icon" aria-hidden="true" />
                </button>
              </h3>
              <div
                className="sgr-faq-panel"
                id={`sgr-faq-a-${idx}`}
                role="region"
                aria-labelledby={`sgr-faq-q-${idx}`}
                inert={!isOpen}
              >
                <div className="sgr-faq-panel-inner">
                  <p className="sgr-faq-answer">{item.answer}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
