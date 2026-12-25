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
export function Tags(
  props: Pick<TagInputProps<string>, 'label' | 'disabled' | 'readOnly' | 'variant' | 'placeholder'>,
) {
  const [tags, setTags] = useState<ReadonlyArray<string>>(['Design', 'Mobile']);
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
