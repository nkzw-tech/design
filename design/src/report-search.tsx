import { TypeaheadDataSource, TypeaheadDataSourceEntry } from '@nkzw/typeahead';
import '#styles/typeahead';
import { Typeahead } from './Typeahead.js';

export function ReportSearch({ element }: { element: Element }) {
  const headings = [
    ...(element.closest('main') ?? document).querySelectorAll<HTMLElement>('h2[id], h3[id]'),
  ];
  const source = new TypeaheadDataSource<HTMLElement>();
  source.addEntries(
    headings.map(
      (heading) =>
        new TypeaheadDataSourceEntry(
          heading.textContent.trim(),
          heading.id,
          heading,
          heading.dataset.keywords?.split(',').map((word) => word.trim()),
        ),
    ),
  );

  const label = element.getAttribute('data-nkzw-search') || 'Find a section';
  return (
    <Typeahead
      blurOnSelect
      clearOnSelect
      dataSource={source}
      emptyResult="No matching sections"
      inputProps={{ 'aria-label': label }}
      onSelect={({ data }) => {
        for (let parent = data.parentElement; parent; parent = parent.parentElement) {
          if (parent.localName === 'details') {
            parent.setAttribute('open', '');
          }
        }
        location.hash = data.id;
        data.tabIndex = -1;
        data.focus({ preventScroll: true });
        data.scrollIntoView({ block: 'start' });
      }}
      placeholder={label}
    />
  );
}
