import { EmptyState, Button } from '@nkzw/design';
import { FolderIcon } from '@phosphor-icons/react/Folder';
import { useState } from 'react';
export function Demo({
  actionLabel,
  icon,
  message,
  title,
}: {
  actionLabel: string;
  icon: boolean;
  message: string;
  title: string;
}) {
  const [done, setDone] = useState(false);
  return (
    <EmptyState
      actions={
        <Button disabled={done} onClick={() => setDone(true)}>
          {actionLabel}
        </Button>
      }
      icon={icon ? <FolderIcon size={28} weight="duotone" /> : undefined}
      title={title}
    >
      {done ? 'Ready' : message}
    </EmptyState>
  );
}
