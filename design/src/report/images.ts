export function images(element: HTMLElement) {
  return Array.from(element.querySelectorAll<HTMLImageElement>('img[src]'), (image) => ({
    detail: image.closest('figure')?.querySelector('figcaption')?.textContent.trim(),
    label: image.alt,
    src: image.src,
    title: image.alt,
  }));
}
