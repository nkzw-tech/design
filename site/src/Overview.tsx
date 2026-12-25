import { SegmentedControl } from '@nkzw/design';
import { groups } from './catalog.js';
import { PreviewCards } from './PreviewCards.js';

function ComponentIndex() {
  return (
    <nav aria-label="All components" className="component-index">
      {groups.map(({ Icon, items, title }) => (
        <section key={title}>
          <h2>
            <Icon aria-hidden size={18} />
            {title}
          </h2>
          <div>
            {items.map((item) => (
              <a href={'#' + item.slug} key={item.slug}>
                {item.title}
              </a>
            ))}
          </div>
        </section>
      ))}
    </nav>
  );
}

export function Overview({
  all,
  appearance,
  density,
}: {
  all: boolean;
  appearance: string;
  density: string;
}) {
  return (
    <div className="overview">
      <div className="nkzw-row nkzw-between">
        <h1>Components</h1>
        <SegmentedControl
          label="Component view"
          onChange={(view) => {
            location.hash = view;
          }}
          options={[
            { label: 'Featured', value: 'components' },
            { label: 'All', value: 'all' },
          ]}
          value={all ? 'all' : 'components'}
        />
      </div>
      {all ? <ComponentIndex /> : <PreviewCards appearance={appearance} density={density} />}
    </div>
  );
}
