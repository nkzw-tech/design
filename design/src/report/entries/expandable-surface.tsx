import { ExpandableSurface } from '../../ExpandableSurface.js';
import { images } from '../images.js';
import { createReportRoot } from '../root.js';

for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-expandable-surface]')) {
  const items = images(element);
  if (items.length) {
    createReportRoot(element).render(
      <ExpandableSurface
        backLabel={element.dataset.backLabel}
        items={items}
        variant={element.dataset.variant === 'panorama' ? 'panorama' : 'folio'}
      >
        {(item) => (
          <>
            <strong>{item.title}</strong>
            {item.detail && <p>{item.detail}</p>}
          </>
        )}
      </ExpandableSurface>,
    );
  }
}
