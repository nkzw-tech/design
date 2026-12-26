import { SplitButton } from '@nkzw/design';
import { useState } from 'react';

export function Demo({ disabled, label }: { disabled: boolean; label: string }) {
  const [format, setFormat] = useState('');
  return (
    <div style={{ position: 'relative' }}>
      <SplitButton
        action={() => setFormat('PDF')}
        disabled={disabled}
        items={['PNG', 'SVG'].map((value) => ({ label: value, value }))}
        label={label}
        menuLabel="Other formats"
        onSelect={setFormat}
      />
      <output
        className="nkzw-hint"
        style={{
          bottom: 'calc(100% + var(--nkzw-space-4))',
          insetInline: 0,
          position: 'absolute',
          textAlign: 'center',
        }}
      >
        {format && format + ' selected'}
      </output>
    </div>
  );
}
