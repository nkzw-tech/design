import { PageHeader, Button } from '@nkzw/design';
import { SunHorizonIcon } from '@phosphor-icons/react/SunHorizon';
import { useState } from 'react';
export function Demo({
  count,
  description,
  divider,
  title,
}: {
  count: boolean;
  description: boolean;
  divider: boolean;
  title: string;
}) {
  const [total, setTotal] = useState(3);
  return (
    <PageHeader
      actions={<Button onClick={() => setTotal((n) => n + 1)}>Add project</Button>}
      as="h2"
      count={count ? total : undefined}
      description={description ? total + ' projects' : undefined}
      divider={divider}
      icon={description ? <SunHorizonIcon size={24} weight="duotone" /> : undefined}
      title={title}
    />
  );
}
