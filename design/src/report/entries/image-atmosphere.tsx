import { ImageAtmosphere } from '../../ImageAtmosphere.js';
import { images } from '../images.js';
import { createReportRoot } from '../root.js';

for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-image-atmosphere]')) {
  const [image] = images(element);
  if (image) {
    createReportRoot(element).render(
      <ImageAtmosphere
        src={image.src}
        variant={element.dataset.variant === 'light' ? 'light' : 'wash'}
      >
        <figure style={{ margin: 0, padding: '8%', textAlign: 'center' }}>
          <img
            alt={image.title}
            src={image.src}
            style={{
              borderRadius: 'var(--nkzw-radius)',
              boxShadow: 'var(--nkzw-shadow-popup)',
              maxHeight: '50vh',
              maxWidth: '100%',
            }}
          />
          {image.detail && <figcaption>{image.detail}</figcaption>}
        </figure>
      </ImageAtmosphere>,
    );
  }
}
