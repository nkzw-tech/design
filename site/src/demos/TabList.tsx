import { TabList } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  label,
  narrow,
  variant,
}: {
  label: string;
  narrow: boolean;
  variant: 'segmented' | 'underline';
}) {
  const [view, setView] = useState('week');
  return (
    <TabList
      items={[
        { label: 'Day', value: 'day' },
        { label: 'Week', value: 'week' },
        { label: 'Month', value: 'month' },
      ]}
      label={label}
      narrow={narrow}
      onChange={setView}
      value={view}
      variant={variant}
    />
  );
}
