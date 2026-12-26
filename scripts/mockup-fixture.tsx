import { MockupWorkspace } from '@nkzw/design/mockups';
import { createRoot } from 'react-dom/client';

const scenario = document.body.dataset.scenario;
const natural = scenario === 'independent';
const screens = natural
  ? ['Search', 'Saved', 'Reading', 'Finished', 'Recent', 'Favorites']
  : scenario === 'single'
    ? ['Search']
    : ['Search', 'Saved'];
createRoot(document.getElementById('root')!).render(
  <MockupWorkspace
    render={({ decision, variant }) =>
      natural ? (
        <p>{(decision + ' books in ' + variant + '. ').repeat(decision.length)}</p>
      ) : (
        <div>{variant}</div>
      )
    }
    renderChoices={
      natural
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
        recommendation: {
          option: 'cards',
          reason: 'Cover art makes a familiar book easier to spot.',
        },
        revision: document.body.dataset.revision ?? 'first',
        task: 'Find a book.',
        title,
      })),
      id: 'results',
      title: 'Results',
    }}
    thumbnailMode={natural ? 'natural' : 'fit'}
  />,
);
