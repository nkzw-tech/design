import inter from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
import { useAppearance } from '../examples/useAppearance.js';
import { AsyncGuide } from '../src/async/AsyncGuide.js';
import { usePreferences } from '../src/Preferences.js';
import { SiteHeader, SiteFooter } from '../src/SiteNavigation.js';

export default function AsyncReact() {
  const { appearance } = useAppearance('apollo-library-appearance');
  const { preferences } = usePreferences();
  return (
    <div
      className="asyncGuide"
      data-density={preferences.density}
      data-nkzw={appearance}
      data-nkzw-accent={preferences.accent}
      data-nkzw-shape={preferences.shape}
    >
      <link as="font" crossOrigin="anonymous" href={inter} rel="preload" type="font/woff2" />
      <SiteHeader page="async-react" />
      <AsyncGuide />
      <SiteFooter page="async-react" />
    </div>
  );
}
