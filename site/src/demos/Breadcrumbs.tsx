import { Breadcrumbs } from '@nkzw/design';

export function Demo({ nested, project }: { nested: boolean; project: string }) {
  return (
    <Breadcrumbs
      items={[
        { href: '#page', label: 'Library' },
        { href: '#card', label: project },
        ...(nested ? [{ label: 'Settings' }] : []),
      ]}
      label="Breadcrumbs"
    />
  );
}
