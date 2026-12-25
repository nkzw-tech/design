import { CopyButton } from '../../CopyButton.js';
import { createReportRoot } from '../root.js';

for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-copy]')) {
  const source = document.getElementById(element.dataset.nkzwCopy ?? '');
  if (source) {
    createReportRoot(element).render(
      <CopyButton text={source.textContent.trim()}>
        {element.dataset.label || undefined}
      </CopyButton>,
    );
  }
}
