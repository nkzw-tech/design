import { Card, CardGrid, Search } from '@nkzw/design';
import { ChangeChart } from '@nkzw/design/charts';
import { ElasticBudget } from '@nkzw/design/elastic-budget';
import { ExplodedView } from '@nkzw/design/exploded-view';
import { ImageAccent } from '@nkzw/design/image-accent';
import { InteractiveEquation } from '@nkzw/design/interactive-equation';
import { LinkedExploration } from '@nkzw/design/linked-exploration';
import { ArrowUpRightIcon } from '@phosphor-icons/react/ArrowUpRight';
import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { componentInfo } from './componentInfo.js';
import { Demo as CardStack } from './demos/CardStack.js';
import { Demo as ComparisonLens } from './demos/ComparisonLens.js';
import { Demo as DirectManipulation } from './demos/DirectManipulation.js';
import { Demo as GenerativeMark } from './demos/GenerativeMark.js';
import { Demo as Scrubber } from './demos/Scrubber.js';
import { Tags } from './demos/Tags.js';
import { Demo as Tree } from './demos/Tree.js';
import { layers } from './printLayers.js';
import { prints } from './prints.js';
import './overview.css';
import type { ExampleName } from './source.js';

function preview(name: ExampleName, content: ReactNode) {
  return { ...componentInfo(name), content };
}

const tags = preview('TagInput', <Tags label="Topics" placeholder="Add a tag…" variant="color" />);

const cardStack = preview('CardStack', <CardStack arrangement="fan" controls={false} />);

const MarkdownEditor = lazy(async () => ({
  default: (await import('@nkzw/design-editor')).MarkdownEditor,
}));
const CodeBlock = lazy(async () => ({
  default: (await import('@nkzw/design/code-block')).CodeBlock,
}));
const labels = Array.from({ length: 16 }, (_, index) => index + ' s');

const textEditing = preview(
  'MarkdownEditor',
  <MarkdownEditor
    aria-label="Release notes"
    value={'## Release notes\n\n- [x] Update the **icons**\n- [ ] Review the *colors*'}
  />,
);

const interactiveEquation = preview(
  'InteractiveEquation',
  <InteractiveEquation
    axis="Workers"
    format={(v) => v.toFixed(1) + ' s'}
    index={4}
    labels={labels.map((_, i) => String(i + 1))}
    name="Export time"
    onChange={() => {}}
    values={labels.map((_, i) => 2 + 96 / (i + 1) + 0.18 * (i + 1))}
    variant="curve"
  />,
);

const directManipulation = preview(
  'DirectManipulation',
  <DirectManipulation disabled={false} step={1} variant="handle" />,
);

const explodedView = preview(
  'ExplodedView',
  <ExplodedView aspectRatio={5 / 6} controls={false} label="Blue hour" layers={layers} />,
);

const scrubber = preview(
  'Scrubber',
  <Scrubber disabled={false} step={1} unit="px" variant="chip" />,
);

const codeBlock = preview(
  'CodeBlock',
  <CodeBlock
    code={
      'export function Gallery() {\n  return (\n    <CardGrid>\n      <Card>Studio</Card>\n    </CardGrid>\n  );\n}'
    }
    name="Gallery.tsx"
  />,
);

const imageAccent = preview(
  'ImageAccent',
  <div className="overview-prints">
    {[prints[1], prints[2], prints[6]].map(({ src, title }) => (
      <ImageAccent key={title} src={src}>
        {(accent) => (
          <div data-nkzw-accent={accent}>
            <img alt="" src={src} />
          </div>
        )}
      </ImageAccent>
    ))}
  </div>,
);

const linkedExploration = preview(
  'LinkedExploration',
  <LinkedExploration
    defaultIndex={9}
    labels={labels}
    series={[
      {
        name: 'Memory',
        values: [32, 42, 53, 44, 55, 64, 75, 65, 80, 147, 91, 62, 69, 58, 43, 30],
      },
      {
        accent: 'purple',
        name: 'CPU',
        values: [42, 61, 58, 72, 75, 67, 77, 83, 65, 23, 68, 72, 79, 65, 52, 28],
      },
    ]}
  />,
);

const tree = preview('Tree', <Tree counts expanded rootLabel="Studio" />);

const generativeMark = preview(
  'GenerativeMark',
  <GenerativeMark seed="Salt wind" size={136} variant="engraved" />,
);

const search = preview(
  'Search',
  <Search
    fields={[{ key: 'status', label: 'Status', options: ['Open', 'Draft'] }]}
    label="Search changes"
    onChange={() => {}}
    placeholder=""
    value={{ filters: [{ field: 'status', operator: 'is', value: 'Open' }], query: '' }}
  />,
);

const comparisonLens = preview('ComparisonLens', <ComparisonLens size={48} variant="circle" />);

const changeChart = preview(
  'ChangeChart',
  <ChangeChart
    items={[
      { after: 24, before: 32, label: 'Parse' },
      { after: 44, before: 40, label: 'Render' },
      { after: 17, before: 20, label: 'Write' },
    ]}
    title="Build time"
    unit="ms"
  />,
);

const elasticBudget = preview(
  'ElasticBudget',
  <ElasticBudget
    items={[{ label: 'CPU' }, { label: 'RAM' }, { label: 'Disk' }]}
    label="Capacity"
    onChange={() => {}}
    value={[20, 32, 48]}
    variant="mix"
  />,
);

const featured = [
  cardStack,
  textEditing,
  tags,
  explodedView,
  comparisonLens,
  interactiveEquation,
  codeBlock,
  scrubber,
  linkedExploration,
  imageAccent,
  search,
  tree,
  elasticBudget,
  changeChart,
  directManipulation,
  generativeMark,
];

export function PreviewCards({
  appearance,
  base = '',
  density,
  Link = 'a',
}: {
  appearance: string;
  base?: string;
  density: string;
  Link?:
    | 'a'
    | ComponentType<{ children: ReactNode; className: string; draggable: boolean; href: string }>;
}) {
  return (
    <CardGrid className="overview-grid" data-density={density} data-nkzw={appearance}>
      {featured.map(({ content, slug, title }) => (
        <Card className="overview-card" key={slug} motion="lift">
          <div aria-hidden="true" className="overview-preview" data-preview={slug} inert>
            <div>
              <Suspense fallback={null}>{content}</Suspense>
            </div>
          </div>
          <Link className="overview-link" draggable={false} href={base + '#' + slug}>
            {title}
            <ArrowUpRightIcon aria-hidden size={16} />
          </Link>
        </Card>
      ))}
    </CardGrid>
  );
}
