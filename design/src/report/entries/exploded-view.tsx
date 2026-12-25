import { ExplodedView } from '../../ExplodedView.js';
import { images } from '../images.js';
import { numberOption } from '../numberOption.js';
import { createReportRoot, messages } from '../root.js';

for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-exploded-view]')) {
  const layers = images(element);
  const { aspectRatio, separation, variant } = element.dataset;
  if (layers.length > 1) {
    createReportRoot(element).render(
      <ExplodedView
        aspectRatio={numberOption(aspectRatio, 1)}
        defaultSeparation={numberOption(separation, 100)}
        label={element.getAttribute('aria-label') || messages.layers}
        layers={layers}
        variant={variant === 'spread' ? 'spread' : 'depth'}
      />,
    );
  }
}
