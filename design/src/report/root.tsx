import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { DesignProvider } from '../locale.js';
import { createMessages, english } from '../messages.js';

// Each standalone report executes its control bundle synchronously in one inline script.
const translations = document.currentScript?.getAttribute('data-nkzw-messages');
export const messages = translations ? createMessages(JSON.parse(translations)) : english;

export function createReportRoot(element: Element) {
  const root = createRoot(element);
  return {
    render(children: ReactNode) {
      root.render(
        <DesignProvider
          locale={document.documentElement.lang || undefined}
          messages={translations ? messages : undefined}
        >
          {children}
        </DesignProvider>,
      );
    },
  };
}
