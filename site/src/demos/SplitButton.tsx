import { SplitButton } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  disabled,
  label,
  menuLabel,
}: {
  disabled: boolean;
  label: string;
  menuLabel: string;
}) {
  const [format, setFormat] = useState('');
  return (
    <div className="nkzw-stack">
      <SplitButton
        action={() => setFormat('PDF')}
        disabled={disabled}
        items={['PNG', 'SVG'].map((value) => ({ label: value, value }))}
        label={label}
        menuLabel={menuLabel}
        onSelect={setFormat}
      />
      <output className="nkzw-hint" style={{ minHeight: 20 }}>
        {format && format + ' selected'}
      </output>
    </div>
  );
}
