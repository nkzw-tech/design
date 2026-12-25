import { useState } from 'react';
import { DirectManipulation } from '../../DirectManipulation.js';
import { numberOption } from '../numberOption.js';
import { createReportRoot, messages } from '../root.js';

function Frames({ element, frames }: { element: HTMLElement; frames: Array<HTMLImageElement> }) {
  const last = frames.length - 1;
  const [index, setIndex] = useState(
    Math.max(0, Math.min(last, Math.round(numberOption(element.dataset.index, 0)))),
  );
  const variant = element.dataset.variant === 'filmstrip' ? 'filmstrip' : 'handle';
  const labels = frames.map((frame) => frame.dataset.label || frame.alt);
  return (
    <DirectManipulation
      format={(i) => labels[i]}
      label={element.getAttribute('aria-label') || messages.frame}
      max={last}
      onChange={setIndex}
      position={(i) => ({
        x: numberOption(frames[i].dataset.x, 0.08 + (0.84 * i) / last),
        y: numberOption(frames[i].dataset.y, 0.5),
      })}
      value={index}
      variant={variant}
    >
      {(i) => <img alt={frames[i].alt} src={frames[i].src} />}
    </DirectManipulation>
  );
}
for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-direct-manipulation]')) {
  const frames = Array.from(element.querySelectorAll<HTMLImageElement>('img[src]'));
  if (frames.length > 1) {
    createReportRoot(element).render(<Frames element={element} frames={frames} />);
  }
}
