import { Card, CardGrid } from '@nkzw/design';
import { ExplodedView } from '@nkzw/design/exploded-view';
import { ImageAccent } from '@nkzw/design/image-accent';
import { InteractiveEquation } from '@nkzw/design/interactive-equation';
import { LinkedExploration } from '@nkzw/design/linked-exploration';
import { ArrowUpRightIcon } from '@phosphor-icons/react/ArrowUpRight';
import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { componentInfo } from './componentInfo.js';
import { Demo as CardStack } from './demos/CardStack.js';
import { Demo as DirectManipulation } from './demos/DirectManipulation.js';
import { Demo as GenerativeMark } from './demos/GenerativeMark.js';
import { Demo as Scrubber } from './demos/Scrubber.js';
import { Tags } from './demos/Tags.js';
import { Demo as Tree } from './demos/Tree.js';
import { layers } from './printLayers.js';
import { prints } from './prints.js';
import './overview.css';
import type { ExampleName } from './source.js';

export function preview(name: ExampleName, content: ReactNode) {
  return { ...componentInfo(name), content };
}

export const tags = preview(
  'TagInput',
  <Tags label="Topics" placeholder="Add a tag…" variant="color" />,
);

export const cardStack = preview('CardStack', <CardStack arrangement="fan" controls={false} />);

const MarkdownEditor = lazy(async () => ({
  default: (await import('@nkzw/design-editor')).MarkdownEditor,
}));
const CodeBlock = lazy(async () => ({
  default: (await import('@nkzw/design/code-block')).CodeBlock,
}));
export const labels = Array.from({ length: 16 }, (_, index) => index + ' s');

export const textEditing = preview(
  'MarkdownEditor',
  <MarkdownEditor
    ariaLabel="Release notes"
    value={'## Release notes\n\n- [x] Update the **icons**\n- [ ] Review the *colors*'}
  />,
);

export const interactiveEquation = preview(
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

export const directManipulation = preview(
  'DirectManipulation',
  <DirectManipulation disabled={false} step={1} variant="handle" />,
);

export const explodedView = preview(
  'ExplodedView',
  <ExplodedView aspectRatio={5 / 6} controls={false} label="Blue hour" layers={layers} />,
);

export const scrubber = preview(
  'Scrubber',
  <Scrubber disabled={false} step={1} unit="px" variant="chip" />,
);

export const codeBlock = preview(
  'CodeBlock',
  <CodeBlock
    code={
      'export function Gallery() {\n  return (\n    <CardGrid>\n      <Card>Studio</Card>\n    </CardGrid>\n  );\n}'
    }
    name="Gallery.tsx"
  />,
);

export const imageAccent = preview(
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

export const linkedExploration = preview(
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

export const tree = preview('Tree', <Tree counts expanded rootLabel="Studio" />);

export const generativeMark = preview(
  'GenerativeMark',
  <GenerativeMark seed="Salt wind" size={136} variant="engraved" />,
);

export function PreviewCards({
  appearance,
  base = '',
  density,
  Link = 'a',
  previews,
}: {
  appearance: string;
  base?: string;
  density: string;
  Link?:
    | 'a'
    | ComponentType<{ children: ReactNode; className: string; draggable: boolean; href: string }>;
  previews: ReadonlyArray<ReturnType<typeof preview>>;
}) {
  return (
    <CardGrid className="overview-grid" data-density={density} data-nkzw={appearance}>
      {previews.map(({ content, slug, title }) => (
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
