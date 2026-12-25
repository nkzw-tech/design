import { useState } from 'react';
import { SharedFraming, type Frame, type FrameFormat } from '../../SharedFraming.js';
import { numberOption } from '../numberOption.js';
import { createReportRoot, messages } from '../root.js';

function Crops({
  element,
  formats,
  image,
  ratio,
}: {
  element: HTMLElement;
  formats: Array<FrameFormat>;
  image: HTMLImageElement;
  ratio: number;
}) {
  const [point, setPoint] = useState<Frame>({ x: 0.5, y: 0.5 });
  const subjects = Array.from(
    element.querySelectorAll<HTMLElement>('[data-x][data-y]'),
    (node, i) => ({
      height: numberOption(node.dataset.height, 0),
      id: String(i),
      label: node.textContent.trim(),
      width: numberOption(node.dataset.width, 0),
      x: Number(node.dataset.x),
      y: Number(node.dataset.y),
    }),
  ).filter((s) => s.label && [s.x, s.y, s.width, s.height].every((n) => n >= 0 && n <= 1));
  return (
    <SharedFraming
      aspectRatio={ratio}
      formats={formats}
      label={element.getAttribute('aria-label') || messages.crops}
      onChange={setPoint}
      subjects={subjects}
      value={point}
      variant={element.dataset.variant === 'pins' ? 'pins' : 'focus'}
    >
      <img alt={image.alt} src={image.src} />
    </SharedFraming>
  );
}
for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-shared-framing]')) {
  const image = element.querySelector<HTMLImageElement>('img[src]');
  const ratio = numberOption(element.dataset.aspectRatio, 0);
  const formats = Array.from(element.querySelectorAll<HTMLElement>('[data-ratio]'), (node) => ({
    aspectRatio: numberOption(node.dataset.ratio, 0),
    label: node.textContent.trim(),
  }));
  if (
    image &&
    ratio > 0 &&
    formats.length &&
    formats.every((f) => f.aspectRatio > 0 && f.label) &&
    new Set(formats.map((f) => f.label)).size === formats.length
  ) {
    createReportRoot(element).render(
      <Crops element={element} formats={formats} image={image} ratio={ratio} />,
    );
  }
}
