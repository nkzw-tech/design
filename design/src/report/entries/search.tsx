import { createRoot } from 'react-dom/client';
import { ReportSearch } from '../../report-search.js';

for (const element of document.querySelectorAll('[data-nkzw-search]')) {
  createRoot(element).render(<ReportSearch element={element} />);
}
