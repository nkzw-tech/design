import { ComparisonLens } from '../../ComparisonLens.js';
import { images } from '../images.js';
import { numberOption } from '../numberOption.js';
import { createReportRoot } from '../root.js';

for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-comparison-lens]')) {
  const [before, after] = images(element);
  const { aspectRatio, size, variant } = element.dataset;
  if (before && after) {
    createReportRoot(element).render(
      <ComparisonLens
        after={<img alt={after.label} src={after.src} />}
        aspectRatio={numberOption(aspectRatio, 1.5)}
        before={<img alt={before.label} src={before.src} />}
        label={element.getAttribute('aria-label') || before.label + ' / ' + after.label}
        size={numberOption(size, 40)}
        variant={variant === 'split' || variant === 'squircle' ? variant : 'circle'}
      />,
    );
  }
}
