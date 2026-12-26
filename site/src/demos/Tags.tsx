import { TagInput, type TagInputProps } from '@nkzw/design';
import { TypeaheadDataSource, TypeaheadDataSourceEntry } from '@nkzw/typeahead';
import { useState } from 'react';
export function data(labels: Array<string>) {
  const dataSource = new TypeaheadDataSource<string>(null, 6);
  const emptySuggestions = labels.map((label) => new TypeaheadDataSourceEntry(label, label, label));
  dataSource.addEntries(emptySuggestions);
  return { dataSource, emptySuggestions };
}
const topics = data(['Design', 'Mobile', 'Web', 'Icons', 'Testing', 'Documentation']);
export function Tags({
  initial = ['Design', 'Mobile'],
  ...props
}: Pick<TagInputProps<string>, 'label' | 'disabled' | 'readOnly' | 'variant' | 'placeholder'> & {
  initial?: ReadonlyArray<string>;
}) {
  const [tags, setTags] = useState(initial);
  return (
    <TagInput
      {...topics}
      {...props}
      emptyResult="No matching tags"
      onChange={setTags}
      value={tags}
    />
  );
}
