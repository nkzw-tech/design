import { TabList } from '@nkzw/design';
import { useState } from 'react';

export function Demo({ variant, wide }: { variant: 'segmented' | 'underline'; wide: boolean }) {
  const [view, setView] = useState('week');
  return (
    <TabList
      items={[
        { label: 'Day', value: 'day' },
        { label: 'Week', value: 'week' },
        { label: 'Month', value: 'month' },
      ]}
      label="Calendar view"
      onChange={setView}
      value={view}
      variant={variant}
      wide={wide}
    />
  );
}
