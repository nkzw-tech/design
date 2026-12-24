import { ExplodedView } from '@nkzw/design/exploded-view';
import { layers } from '../printLayers.js';

export function Demo({
  controls,
  defaultSeparation,
  duration,
  variant,
}: {
  controls: boolean;
  defaultSeparation: number;
  duration: number;
  variant: 'depth' | 'spread';
}) {
  return (
    <ExplodedView
      aspectRatio={5 / 6}
      controls={controls}
      defaultSeparation={defaultSeparation}
      duration={duration}
      key={defaultSeparation}
      label="Blue hour"
      layers={layers}
      variant={variant}
    />
  );
}
