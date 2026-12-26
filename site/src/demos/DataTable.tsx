import { DataTable } from '@nkzw/design';

export function Demo({ download }: { download: boolean }) {
  return (
    <DataTable
      columns={['Build', 'Median', 'P95', 'Memory']}
      download={download ? 'results.csv' : undefined}
      label="Build times"
      rows={[
        ['Dev', '236 ms', '291 ms', '88 MB'],
        ['Release', '812 ms', '943 ms', '156 MB'],
        ['Rebuild', '47 ms', '62 ms', '53 MB'],
        ['Cached', '14 ms', '20 ms', '36 MB'],
      ]}
    />
  );
}
