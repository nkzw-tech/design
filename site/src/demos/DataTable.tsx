import { DataTable } from '@nkzw/design';

export function Demo({ download, label }: { download: boolean; label: string }) {
  return (
    <DataTable
      columns={['Method', 'Time (ms)']}
      download={download ? 'results.csv' : undefined}
      label={label}
      rows={[
        ['Cached', 14],
        ['Stream', 23],
        ['Inline', 47],
      ]}
    />
  );
}
