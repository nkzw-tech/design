import '../examples/skill.css';
import inter from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
import { CopyButton, Holo, SegmentedControl, Field, Select } from '@nkzw/design';
import { setupPlan, options } from '@nkzw/design/setup';
import { Header, Footer } from '@nkzw/design/site';
import { ArrowRightIcon } from '@phosphor-icons/react/ArrowRight';
import { ArrowUpRightIcon } from '@phosphor-icons/react/ArrowUpRight';
import { ChartLineUpIcon } from '@phosphor-icons/react/ChartLineUp';
import { CheckIcon } from '@phosphor-icons/react/Check';
import { CornersOutIcon } from '@phosphor-icons/react/CornersOut';
import { PresentationIcon } from '@phosphor-icons/react/Presentation';
import { StackSimpleIcon } from '@phosphor-icons/react/StackSimple';
import { TerminalWindowIcon } from '@phosphor-icons/react/TerminalWindow';
import { useNavigation } from '@void/react';
import { Activity, lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { useAppearance } from '../../examples/useAppearance.js';
import { skills } from '../examples/skills.js';
import { ApolloLogo } from '../Logo.js';
import { StyleFields, usePreferences } from '../Preferences.js';
import {
  PreviewCards,
  cardStack,
  textEditing,
  tags,
  interactiveEquation,
  directManipulation,
  explodedView,
  scrubber,
  codeBlock,
  imageAccent,
  linkedExploration,
  tree,
  generativeMark,
} from '../PreviewCards.js';
import { SiteLink } from '../SiteLink.js';
import athena from './assets/athena.png';
import codiff from './assets/codiff.png';
import fbtee from './assets/fbtee.svg';
import pocket from './assets/pocket.svg';
import { Background } from './Background.js';
import '@nkzw/design/nakazawa.css';
import { Codiff } from './Codiff.js';
import { Prompt, Terminal } from './SetupPreview.js';
import './home.css';
import './apps.css';

const featured = [
  cardStack,
  textEditing,
  tags,
  interactiveEquation,
  directManipulation,
  explodedView,
  scrubber,
  codeBlock,
  imageAccent,
  linkedExploration,
  tree,
  generativeMark,
];
const apps = [
  {
    Demo: Codiff,
    description:
      'Review code in the desktop app or your terminal and share walkthroughs on the web.',
    icon: codiff,
    key: 'codiff',
    name: 'Codiff',
    url: 'https://codiff.dev',
  },
  {
    Demo: lazy(() => import('./Folio.js')),
    description: 'Build a binder, track missing cards and inspect the holographic foil.',
    icon: pocket,
    key: 'folio',
    name: 'Pocket Folio',
    url: 'https://folio.nakazawa.tech',
  },
  {
    Demo: lazy(() => import('./Mixer.js')),
    description: 'Tune the timing and sound of each shot in this turn-based strategy game.',
    icon: athena,
    key: 'athena',
    name: 'Athena Crisis',
    url: 'https://athenacrisis.com',
  },
  {
    Demo: lazy(() => import('../examples/Report.js')),
    icon: <ChartLineUpIcon weight="bold" />,
    key: 'report',
    name: 'Technical report',
    short: 'Report',
    skill: skills.report,
    url: '/report',
  },
  {
    Demo: lazy(() => import('../examples/Mockup.js')),
    icon: <StackSimpleIcon className="reviewIcon" weight="duotone" />,
    key: 'mockup',
    name: 'Design review',
    short: 'Review',
    skill: skills.mockup,
    url: '/mockup',
  },
  {
    Demo: lazy(() => import('./Fbtee.js')),
    description:
      'Type your name and choose a greeting on the ribbon, or try Arabic for a right-to-left layout.',
    icon: fbtee,
    key: 'fbtee',
    name: 'fbtee',
    url: 'https://fbtee.dev',
  },
  {
    Demo: lazy(() => import('./FateDeck.js')),
    description: 'Step through a talk on fate and try an optimistic update right in the slides.',
    icon: <PresentationIcon weight="duotone" />,
    key: 'remdx',
    name: 'ReMDX',
    url: 'https://github.com/nkzw-tech/remdx',
  },
];

function Customize({ change, preferences }: ReturnType<typeof usePreferences>) {
  const { command, prompt } = setupPlan(preferences);
  const [output, setOutput] = useState('prompt');
  return (
    <section aria-labelledby="start">
      <h2 id="start">Start using Apollo today</h2>
      <div id="setup">
        <div className="options">
          <Field label="Project" layout="inline">
            {(props) => (
              <Select
                {...props}
                onChange={(value) => change({ project: value === 'new' ? 'new' : 'existing' })}
                value={preferences.project}
              >
                <option value="existing">Existing app</option>
                <option value="new">New app</option>
              </Select>
            )}
          </Field>
          <div aria-label="Accent" className="palette" role="group">
            <span className="nkzw-label">Accent</span>
            <div>
              {options.accent.map((accent) => {
                const name = accent[0].toUpperCase() + accent.slice(1);
                return (
                  <button
                    aria-label={name}
                    aria-pressed={preferences.accent === accent}
                    data-nkzw-accent={accent}
                    key={accent}
                    onClick={() => change({ accent })}
                    title={name}
                    type="button"
                  >
                    {preferences.accent === accent && <CheckIcon weight="bold" />}
                  </button>
                );
              })}
            </div>
          </div>
          <StyleFields change={change} preferences={preferences} />
        </div>
        <div className="handoff">
          <SegmentedControl
            label="Setup method"
            onChange={setOutput}
            options={[
              { label: 'Agent prompt', value: 'prompt' },
              {
                label: (
                  <>
                    <TerminalWindowIcon />
                    Terminal
                  </>
                ),
                value: 'cli',
              },
            ]}
            value={output}
          />
          <div className="setupPreview" data-output={output}>
            <Prompt text={prompt} />
            <Terminal command={command} />
          </div>
          <div className="copyActions">
            <CopyButton text={prompt}>Copy prompt</CopyButton>
            <CopyButton text={command}>Copy command</CopyButton>
          </div>
        </div>
      </div>
    </section>
  );
}

const install = 'pnpx @nkzw/design install';
function AgentSkills() {
  return (
    <section aria-labelledby="agent-skills" className="agentSkills">
      <div>
        <h2 id="agent-skills">Use Apollo with your agent</h2>
        <p>Install the skills once, then restart your agent.</p>
        <div className="skillInstall">
          <code>{install}</code>
          <CopyButton iconOnly text={install}>
            Copy install command
          </CopyButton>
        </div>
      </div>
      <div className="skillRequests">
        {[
          [skills.mockup.name, skills.mockup.request, 'mockup'],
          [skills.report.name, skills.report.request, 'report'],
          ['$design', 'Build a pull request inbox with a diff viewer.', 'codiff'],
        ].map(([name, request, key]) => (
          <a
            href={'#examples/' + key}
            key={name}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
              }
              event.preventDefault();
              selectExample(key);
              requestAnimationFrame(() => document.getElementById('examples')?.scrollIntoView());
            }}
          >
            <code>{name}</code>
            <span>{request}</span>
            <ArrowRightIcon aria-hidden />
          </a>
        ))}
      </div>
    </section>
  );
}

function selectExample(key: string) {
  history.replaceState(history.state, '', '#examples/' + key);
  window.dispatchEvent(new Event('apollo-example'));
}

function subscribeExample(refresh: () => void) {
  window.addEventListener('hashchange', refresh);
  window.addEventListener('apollo-example', refresh);
  return () => {
    window.removeEventListener('hashchange', refresh);
    window.removeEventListener('apollo-example', refresh);
  };
}

function Showcase({ density }: { density: string }) {
  const { location: destination } = useNavigation();
  const hash = useSyncExternalStore(
    subscribeExample,
    () => (destination?.pathname === '/' ? destination.hash : location.hash),
    () => '',
  );
  const current = apps.find((item) => hash === '#examples/' + item.key) ?? apps[0];
  const active = current.name;
  function select(name: string) {
    const app = apps.find((item) => item.name === name)!;
    selectExample(app.key);
  }
  return (
    <section className="spot" id="examples">
      <h2 id={'examples/' + current.key}>Apollo in the real world</h2>
      <SegmentedControl
        className="switcher"
        label="Explore examples"
        onChange={select}
        options={apps.map(({ icon, name, short }) => ({
          ariaLabel: name,
          label: (
            <>
              {typeof icon === 'string' ? <img alt="" src={icon} /> : icon}
              {short ? (
                <>
                  <span className="fullName">{name}</span>
                  <span className="shortName">{short}</span>
                </>
              ) : (
                <span>
                  {name.split(' ')[0]}
                  <span className="fullName">{name.slice(name.split(' ')[0].length)}</span>
                </span>
              )}
            </>
          ),
          value: name,
        }))}
        value={active}
        wide
      />
      <div className="exampleSummaries">
        {apps.map(({ description, key, name, skill, url }) => (
          <div className={skill ? 'exampleSkill' : 'appSummary'} inert={name !== active} key={key}>
            {skill ? (
              <>
                <p>
                  <code>{skill.name}</code> {skill.description}
                </p>
                <CopyButton text={skill.prompt}>Copy example prompt</CopyButton>
                <SiteLink href={url}>
                  <CornersOutIcon aria-hidden weight="bold" /> Expand
                </SiteLink>
              </>
            ) : (
              <>
                <a href={url}>
                  {name}
                  <ArrowUpRightIcon aria-hidden weight="bold" />
                </a>
                <span>{description}</span>
              </>
            )}
          </div>
        ))}
      </div>
      <div className="showcase">
        {apps.map(({ Demo, name }) => (
          <Activity key={name} mode={name === active ? 'visible' : 'hidden'}>
            <div>
              <Suspense fallback={<div aria-busy className="loading" />}>
                <Demo density={density} />
              </Suspense>
            </div>
          </Activity>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const { change, preferences } = usePreferences();
  const { appearance } = useAppearance('apollo-library-appearance');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Hydration restores the saved project and density. Both fonts affect prompt wrapping.
    void Promise.allSettled([
      document.fonts.load('15px Inter'),
      document.fonts.load('14px "Fira Code"'),
    ]).then(() => setReady(true));
  }, []);
  return (
    <div
      className="home"
      data-density={preferences.density}
      data-nkzw={appearance}
      data-nkzw-accent={preferences.accent}
      data-nkzw-shape={preferences.shape}
      data-pending={!ready || undefined}
    >
      <link as="font" crossOrigin="anonymous" href={inter} rel="preload" type="font/woff2" />
      <Background />
      <Header brand={studio} github={repository}>
        <SiteNavigation />
      </Header>
      <div className="homeWrap">
        <main>
          <div className="intro">
            <h1 aria-label="Apollo">
              <ApolloLogo />
            </h1>
            <p>A design system for every app, interactive report and mockup.</p>
            <div className="actionRow">
              <SiteLink className="nkzw-button" data-nkzw-motion="subtle" href="/components">
                Explore all components <ArrowRightIcon aria-hidden />
              </SiteLink>
            </div>
          </div>
          <Customize change={change} preferences={preferences} />
          <AgentSkills />
          <section aria-labelledby="components" className="overview">
            <h2 id="components">Components</h2>
            <PreviewCards
              appearance={appearance}
              base="/components"
              density={preferences.density}
              Link={SiteLink}
              previews={featured}
            />
          </section>
          <Showcase density={preferences.density} />
        </main>
      </div>
      <Footer brand={studio} github={repository}>
        <SiteNavigation />
      </Footer>
    </div>
  );
}

const repository = 'https://github.com/nkzw-tech/design';
const studio = (
  <a className="nkzw-nakazawa" href="https://nakazawa.tech">
    <Holo variant="opal">Nakazawa Tech</Holo>
  </a>
);

function SiteNavigation() {
  return (
    <>
      <a href="#start">Get started</a>
      <a href="#agent-skills">Skills</a>
      <SiteLink href="/components">Components</SiteLink>
      <a href="#examples">Examples</a>
    </>
  );
}
