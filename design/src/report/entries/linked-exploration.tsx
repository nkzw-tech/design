import { createRoot } from 'react-dom/client';
import { LinkedExploration } from '../../LinkedExploration.js';
import { numberOption } from '../numberOption.js';
import { samples } from '../table.js';

for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-linked-exploration]')) {
  const data = samples(element.dataset.nkzwLinkedExploration);
  if (data) {
    createRoot(element).render(
      <LinkedExploration
        defaultIndex={numberOption(element.dataset.index, 0)}
        defaultPinned={element.hasAttribute('data-pinned')}
        labels={data.labels}
        series={data.series}
      />,
    );
  }
}
