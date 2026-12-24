import { KeyboardShortcuts } from '@nkzw/design';

export function Demo({
  label,
  searchable,
  title,
}: {
  label: string;
  searchable: boolean;
  title: string;
}) {
  return (
    <KeyboardShortcuts
      items={[
        { keys: '⌘ K', label: 'Find a project' },
        { keys: '⌘ N', label: 'New project' },
        { keys: '⌘ S', label: 'Save' },
      ]}
      label={label}
      searchable={searchable}
      title={title}
    />
  );
}
