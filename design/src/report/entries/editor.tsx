import { MarkdownEditor } from '@nkzw/design-editor';
import { createReportRoot, messages } from '../root.js';

for (const element of document.querySelectorAll<HTMLElement>('div[data-nkzw-editor]')) {
  const initial = element.textContent;
  element.dataset.value = initial;
  createReportRoot(element).render(
    <MarkdownEditor
      aria-label={element.dataset.nkzwEditor || messages.notes}
      onChange={(markdown) => {
        element.dataset.value = markdown;
        element.dispatchEvent(new Event('change', { bubbles: true }));
      }}
      placeholder={element.dataset.placeholder}
      toolbar={false}
      value={initial}
    />,
  );
}
