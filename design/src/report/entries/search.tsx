import { ReportSearch } from '../../report-search.js';
import { createReportRoot } from '../root.js';

for (const element of document.querySelectorAll('[data-nkzw-search]')) {
  createReportRoot(element).render(<ReportSearch element={element} />);
}
