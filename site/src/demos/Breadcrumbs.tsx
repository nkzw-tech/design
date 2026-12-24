import { Breadcrumbs } from '@nkzw/design';

export function Demo({
  label,
  nested,
  project,
}: {
  label: string;
  nested: boolean;
  project: string;
}) {
  return (
    <Breadcrumbs
      items={[
        { href: '#page', label: 'Library' },
        { href: '#card', label: project },
        ...(nested ? [{ label: 'Settings' }] : []),
      ]}
      label={label}
    />
  );
}
