import { MarkdownEditor } from '@nkzw/design-editor';
import { createRoot } from 'react-dom/client';

for (const element of document.querySelectorAll<HTMLElement>('div[data-nkzw-editor]')) {
  const initial = element.textContent;
  element.dataset.value = initial;
  createRoot(element).render(
    <MarkdownEditor
      ariaLabel={element.dataset.nkzwEditor || 'Notes'}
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
