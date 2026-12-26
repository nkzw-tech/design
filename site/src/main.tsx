import { Button, CopyButton, Dialog } from '@nkzw/design';
import { GearIcon } from '@phosphor-icons/react/Gear';
import {
  useState,
  useEffect,
  useLayoutEffect,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from 'react';
import { useAppearance } from '../examples/useAppearance.js';
import { components } from './catalog.js';
import { AccentPicker, TextGuide } from './Guide.js';
import { ApolloLogo } from './Logo.js';
import { MotionGuide } from './MotionGuide.js';
import { Overview } from './Overview.js';
import { usePreferences, StyleFields } from './Preferences.js';
import { Sidebar } from './Sidebar.js';
import { componentModule } from './source.js';
import './library.css';

function subscribe(navigate: () => void) {
  window.addEventListener('hashchange', navigate);
  return () => window.removeEventListener('hashchange', navigate);
}
function OfflineHeader({ children }: { children: ReactNode }) {
  return (
    <header className="library-header">
      <a aria-label="Apollo components" className="library-brand" href="#components">
        <ApolloLogo />
      </a>
      {children}
    </header>
  );
}

export default function Library({
  destinationHash,
  Header = OfflineHeader,
  PageTitle,
}: {
  destinationHash?: string;
  Header?: ComponentType<{ children: ReactNode }>;
  PageTitle?: ComponentType<{ title: string }>;
}) {
  const hash = useSyncExternalStore(
    subscribe,
    // Void can mount the library before committing the destination to history.
    () => (destinationHash ?? location.hash).slice(1),
    () => null,
  );
  useLayoutEffect(() => {
    if (hash !== null) {
      document.documentElement.classList.remove('opening-component');
    }
  }, [hash]);
  const route =
    hash === 'markdown-source' || hash === 'markdown-editor'
      ? 'text-editing'
      : hash || 'components';
  const [settings, setSettings] = useState(false);
  const { appearance, picker } = useAppearance('apollo-library-appearance');
  const { change, preferences } = usePreferences();
  const { accent, density, shape } = preferences;
  const component = components.find((item) => item.slug === route);
  const { name, Playground, title } = component ?? components[0];
  const overview = !component && route !== 'text' && route !== 'motion';
  const pageTitle = overview
    ? 'Components'
    : route === 'text'
      ? 'Text styles'
      : route === 'motion'
        ? 'Motion'
        : title;
  const stack = name === 'Stack' || name === 'VStack';
  const statement =
    name === 'MarkdownEditor'
      ? "import { MarkdownEditor } from '@nkzw/design-editor';\nimport { MarkdownSource } from '@nkzw/design-editor/source';"
      : name === 'Stack'
        ? "import Stack from '@nkzw/stack';"
        : 'import { ' + name + " } from '" + componentModule(name) + "';";
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [hash]);
  const documentTitle = pageTitle + ' · Apollo';
  return (
    <div
      className="library"
      data-density={density}
      data-nkzw={appearance}
      data-nkzw-accent={accent === 'blue' ? undefined : accent}
      data-nkzw-shape={shape}
    >
      {PageTitle ? <PageTitle title={documentTitle} /> : <title>{documentTitle}</title>}
      <a
        className="nkzw-button skip-link"
        href="#content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('content')?.focus();
        }}
      >
        Skip to content
      </a>
      <Header>
        <div className="nkzw-row">
          {picker}
          <AccentPicker accent={accent} onChange={(accent) => change({ accent })} />
          <Button
            aria-label="Preview settings"
            icon={<GearIcon />}
            iconOnly
            onClick={() => setSettings(true)}
          />
        </div>
      </Header>
      <div className="catalog">
        <Sidebar route={route} />
        <main aria-label={pageTitle} id="content" tabIndex={-1}>
          {overview ? (
            <Overview all={route === 'all'} appearance={appearance} density={density} />
          ) : route === 'text' ? (
            <TextGuide />
          ) : route === 'motion' ? (
            <MotionGuide appearance={appearance} />
          ) : (
            <>
              <div className="nkzw-row nkzw-between">
                <h1>{title}</h1>
              </div>
              <div className="import-line nkzw-row">
                <code>{statement}</code>
                <CopyButton iconOnly text={statement}>
                  Copy import
                </CopyButton>
              </div>
              {(name === 'Grid' || name === 'CardGrid' || stack) && (
                <p className="layout-guide">
                  {stack ? (
                    <>
                      Use <a href="#grid">Grid</a> when columns should line up across rows.
                    </>
                  ) : (
                    <>
                      For content that sizes itself, use <a href="#stack">Stack</a> for rows or{' '}
                      <a href="#vstack">VStack</a> for vertical groups.
                    </>
                  )}
                </p>
              )}
              <Playground
                accent={accent}
                appearance={appearance}
                density={density}
                initialMarkdown={hash === 'markdown-source'}
                key={hash}
                shape={shape}
              />
            </>
          )}
        </main>
      </div>
      <Dialog onOpenChange={setSettings} open={settings} size="small" title="Preview settings">
        {Header !== OfflineHeader && <div className="settingsAppearance">{picker}</div>}
        <StyleFields change={change} preferences={preferences} />
      </Dialog>
    </div>
  );
}
