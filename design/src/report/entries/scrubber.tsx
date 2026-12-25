import { useState } from 'react';
import { Scrubber } from '../../Scrubber.js';
import { numberOption } from '../numberOption.js';
import { createReportRoot, messages } from '../root.js';

function Input({ element, initial }: { element: HTMLElement; initial: number }) {
  const [value, setValue] = useState(initial);
  const { max, min, step, unit, variant } = element.dataset;
  return (
    <Scrubber
      label={element.getAttribute('aria-label') || messages.value}
      max={numberOption(max, 100)}
      min={numberOption(min, 0)}
      onChange={(next) => {
        setValue(next);
        element.setAttribute('data-value', String(next));
        element.dispatchEvent(new Event('input', { bubbles: true }));
      }}
      step={numberOption(step, 1)}
      unit={unit}
      value={value}
      variant={variant === 'chip' || variant === 'stepper' ? variant : 'underline'}
    />
  );
}

for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-scrubber]')) {
  const initial = numberOption(element.textContent, Number.NaN);
  const { max, min, step } = element.dataset;
  if (
    initial >= numberOption(min, 0) &&
    initial <= numberOption(max, 100) &&
    numberOption(step, 1) > 0
  ) {
    element.dataset.value = String(initial);
    createReportRoot(element).render(<Input element={element} initial={initial} />);
  }
}
