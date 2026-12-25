import { useEffect, useState } from 'react';

// A sample belongs to a specific image and strategy, including while its replacement loads.
export function useImageSample<T, S = undefined>(
  src: string,
  sample: (image: HTMLImageElement, strategy: S) => T,
  strategy: S,
) {
  const [result, setResult] = useState<{ src: string; strategy: S; value: T }>();
  useEffect(() => {
    if (!src) {
      return;
    }
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      try {
        setResult({ src, strategy, value: sample(image, strategy) });
      } catch {
        // A cross-origin image can load but still deny canvas access.
      }
    };
    image.src = src;
    return () => {
      image.onload = null;
    };
  }, [src, sample, strategy]);
  return result?.src === src && result.strategy === strategy ? result.value : undefined;
}
