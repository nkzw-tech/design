import { SideSheet, Button, Switch } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  mode,
  side,
  title,
}: {
  mode: 'overlay' | 'docked';
  side: 'right' | 'left';
  title: string;
}) {
  const [open, setOpen] = useState(mode === 'docked');
  const [shared, setShared] = useState(false);
  return (
    <div
      style={{
        background: 'var(--nkzw-canvas)',
        border: '1px solid var(--nkzw-border)',
        display: 'flex',
        flexDirection: side === 'left' ? 'row-reverse' : 'row',
        minHeight: 148,
        width: '100%',
      }}
    >
      <div className="nkzw-stack" style={{ flex: 1, minWidth: 0, padding: 12 }}>
        <strong>Studio</strong>
        <span className="nkzw-hint">{shared ? 'Shared' : 'Private'}</span>
        <Button onClick={() => setOpen((v) => !v)}>{open ? 'Hide' : 'Inspect'}</Button>
      </div>
      <SideSheet mode={mode} onOpenChange={setOpen} open={open} side={side} title={title}>
        <Switch checked={shared} label="Share" onChange={setShared} />
      </SideSheet>
    </div>
  );
}
