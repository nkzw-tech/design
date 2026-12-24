import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Silk } from './Silk.js';

const Warp = lazy(async () => ({ default: (await import('@paper-design/shaders-react')).Warp }));
const colors = ['#b0caff', '#e7edff', '#7e85fc', '#9c70f6', '#f6c2ea', '#c0eaff', '#5caaff'];
export function Background() {
  const surface = useRef<HTMLDivElement>(null);
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    const root = surface.current!;
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    let visible = false;
    let capable: boolean | undefined;
    function refresh() {
      const enabled = visible && motion.matches && !document.hidden;
      if (enabled && capable === undefined) {
        const gl = document.createElement('canvas').getContext('webgl2');
        capable = !!gl;
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
      }
      setAnimate(enabled && !!capable);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    });
    observer.observe(root);
    document.addEventListener('visibilitychange', refresh);
    motion.addEventListener('change', refresh);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', refresh);
      motion.removeEventListener('change', refresh);
    };
  }, []);
  return (
    <div aria-hidden className="sky" ref={surface}>
      {animate && (
        <Suspense fallback={null}>
          <Warp
            className="aurora"
            colors={colors}
            distortion={0.18}
            height="100%"
            maxPixelCount={820_000}
            rotation={-22}
            shape="stripes"
            shapeScale={0.19}
            softness={0.84}
            speed={1.2}
            swirl={0.54}
            swirlIterations={6}
            width="100%"
          />
        </Suspense>
      )}
      <Silk />
    </div>
  );
}
