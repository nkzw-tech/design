import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SelectiveUndo } from '../../SelectiveUndo.js';
import { numberOption } from '../numberOption.js';

function Layers({ element, images }: { element: HTMLElement; images: Array<HTMLImageElement> }) {
  const [value, setValue] = useState<ReadonlyArray<string>>([]);
  const edits = images.slice(1).map((image, i) => {
    const { x, y } = image.dataset;
    return {
      id: String(i + 1),
      label: 'Add ' + image.alt,
      position: x && y ? { x: numberOption(x, 0.5), y: numberOption(y, 0.5) } : undefined,
      preview: <img alt="" src={image.src} />,
      undoLabel: 'Remove ' + image.alt,
    };
  });
  return (
    <SelectiveUndo
      edits={edits}
      label={element.getAttribute('aria-label') || 'Edits'}
      onChange={setValue}
      value={value}
      variant={element.dataset.variant === 'stack' ? 'stack' : 'map'}
    >
      {(undone) => (
        <div style={{ display: 'grid' }}>
          {images.map((image, i) =>
            undone.includes(String(i)) ? null : (
              <img alt={image.alt} key={i} src={image.src} style={{ gridArea: '1 / 1' }} />
            ),
          )}
        </div>
      )}
    </SelectiveUndo>
  );
}
for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-selective-undo]')) {
  const images = Array.from(element.querySelectorAll<HTMLImageElement>('img[src]'));
  if (images.length > 1) {
    createRoot(element).render(<Layers element={element} images={images} />);
  }
}
