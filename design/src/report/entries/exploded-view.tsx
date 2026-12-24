import { createRoot } from 'react-dom/client';
import { ExplodedView } from '../../ExplodedView.js';
import { images } from '../images.js';
import { numberOption } from '../numberOption.js';

for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-exploded-view]')) {
  const layers = images(element);
  const { aspectRatio, separation, variant } = element.dataset;
  if (layers.length > 1) {
    createRoot(element).render(
      <ExplodedView
        aspectRatio={numberOption(aspectRatio, 1)}
        defaultSeparation={numberOption(separation, 100)}
        label={element.getAttribute('aria-label') || 'Layers'}
        layers={layers}
        variant={variant === 'spread' ? 'spread' : 'depth'}
      />,
    );
  }
}
