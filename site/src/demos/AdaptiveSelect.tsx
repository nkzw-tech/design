import { AdaptiveSelect, Box, Holo, holoVariants, type HoloVariant } from '@nkzw/design';
import { useState } from 'react';

const options = holoVariants.map((value) => ({
  label: value[0].toUpperCase() + value.slice(1).replace('-', ' '),
  value,
}));

export function Demo({
  initialFinish = 'gold-leaf',
  ...props
}: {
  disabled: boolean;
  initialFinish?: HoloVariant;
  overflow: 'promote' | 'order' | 'menu';
  wide: boolean;
}) {
  const [finish, setFinish] = useState<HoloVariant>(initialFinish);
  return (
    <div className="nkzw-stack" style={{ containerType: 'inline-size', width: '100%' }}>
      <Box
        style={{
          display: 'grid',
          fontSize: 'clamp(24px, 22cqw, 84px)',
          fontWeight: 680,
          height: 132,
          letterSpacing: '-0.075em',
          lineHeight: 1.2,
          padding: 12,
          placeItems: 'center',
        }}
      >
        <Holo mode="always" variant={finish}>
          Apollo
        </Holo>
      </Box>
      <AdaptiveSelect
        {...props}
        label="Finish"
        onChange={setFinish}
        options={options}
        value={finish}
      />
    </div>
  );
}
