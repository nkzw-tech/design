import { Tabs, Field, TextField, Checkbox } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  label,
  variant,
  wide,
}: {
  label: string;
  variant: 'segmented' | 'underline';
  wide: boolean;
}) {
  const [invite, setInvite] = useState(true);
  return (
    <Tabs
      items={[
        {
          content: (
            <Field label="Workspace">
              {(input) => <TextField {...input} defaultValue="Studio" />}
            </Field>
          ),
          label: 'General',
          value: 'general',
        },
        {
          content: <Checkbox checked={invite} label="Allow invites" onChange={setInvite} />,
          label: 'Access',
          value: 'access',
        },
        { content: 'Hana Ito and Jun Park', label: 'Team', value: 'team' },
      ]}
      label={label}
      variant={variant}
      wide={wide}
    />
  );
}
