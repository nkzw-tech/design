import './skill.css';
import { Button, CopyButton, Dialog } from '@nkzw/design';
import { CodeBlock } from '@nkzw/design/code-block';
import { ArrowLeftIcon } from '@phosphor-icons/react/ArrowLeft';
import { CodeIcon } from '@phosphor-icons/react/Code';
import { XIcon } from '@phosphor-icons/react/X';
import type { LinkProps } from '@void/react';
import { type ReactNode, useState } from 'react';
import { useAppearance } from '../../examples/useAppearance.js';
import { usePreferences } from '../Preferences.js';
import { SiteLink } from '../SiteLink.js';
import { skills } from './skills.js';
import playback from './usePlayback.ts?raw';
import './examples.css';

type File = { code: string; language?: string; name: string };
export function ExamplePage({
  children,
  example,
  files,
  title,
}: {
  children: ReactNode;
  example: 'report' | 'mockup';
  files: [File, ...Array<File>];
  title: string;
}) {
  const { description, name, prompt } = skills[example];
  const { preferences } = usePreferences();
  const { appearance } = useAppearance('apollo-library-appearance');
  const [source, setSource] = useState(false);
  const hash = '#examples/' + example;
  const returnLink = {
    href: '/' + hash,
    onNavigate(event) {
      // Let Void restore the exact scroll position when returning to the original entry.
      const entry = window.navigation?.currentEntry;
      const previous = entry && window.navigation.entries()[entry.index - 1];
      const from = previous?.url && new URL(previous.url);
      if (from && from.pathname === '/' && from.hash === hash) {
        event.preventDefault();
        history.back();
      }
    },
    replace: true,
  } satisfies LinkProps;
  return (
    <main
      className="examplePage"
      data-density={preferences.density}
      data-nkzw={appearance}
      data-nkzw-accent={preferences.accent}
      data-nkzw-shape={preferences.shape}
    >
      <header>
        <SiteLink {...returnLink}>
          <ArrowLeftIcon />
          Apollo
        </SiteLink>
        <h1>{title}</h1>
        <div className="exampleActions">
          <Button icon={<CodeIcon />} onClick={() => setSource(true)}>
            Source
          </Button>
          <SiteLink
            {...returnLink}
            aria-label="Close"
            className="nkzw-button"
            data-icon-only
            data-variant="quiet"
          >
            <XIcon aria-hidden size={18} />
          </SiteLink>
        </div>
      </header>
      <div className="exampleSkill">
        <p>
          <code>{name}</code> {description}
        </p>
        <CopyButton text={prompt}>Copy example prompt</CopyButton>
      </div>
      <div className="exampleBody">{children}</div>
      <Dialog onOpenChange={setSource} open={source} size="wide" title="Prompt and source">
        <div className="exampleSource">
          <p>{prompt}</p>
          <CopyButton text={prompt}>Copy prompt</CopyButton>
          {source && <CodeBlock files={[...files, { code: playback, name: 'usePlayback.ts' }]} />}
        </div>
      </Dialog>
    </main>
  );
}
