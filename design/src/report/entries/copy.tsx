import { createRoot } from 'react-dom/client';
import { CopyButton } from '../../CopyButton.js';

for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-copy]')) {
  const source = document.getElementById(element.dataset.nkzwCopy ?? '');
  if (source) {
    createRoot(element).render(
      <CopyButton text={source.textContent.trim()}>{element.dataset.label || 'Copy'}</CopyButton>,
    );
  }
}
