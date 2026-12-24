import { MockupWorkspace } from '@nkzw/design/mockups';
import { createRoot } from 'react-dom/client';

const scenario = document.body.dataset.scenario;
const screens = scenario === 'single' ? ['Search'] : ['Search', 'Saved'];
createRoot(document.getElementById('root')!).render(
  <MockupWorkspace
    render={({ variant }) => <div>{variant}</div>}
    renderChoices={
      scenario === 'independent'
        ? undefined
        : ({ Saved, Search }) => (
            <div>
              {Search} and {Saved}
            </div>
          )
    }
    review={{
      decisions: screens.map((title) => ({
        id: title,
        options: [
          { id: 'rows', label: 'Rows' },
          { id: 'cards', label: 'Cards' },
        ],
        revision: 'first',
        task: 'Find a book.',
        title,
      })),
      id: 'results',
      title: 'Results',
    }}
  />,
);
