import { Avatar, Button, Holo, Slider, Switch } from '@nkzw/design';
import { Histogram, RankedBars, StackedArea } from '@nkzw/design/charts';
import { ElasticBudget } from '@nkzw/design/elastic-budget';
import { ImageAtmosphere } from '@nkzw/design/image-atmosphere';
import { CheckIcon } from '@phosphor-icons/react/Check';
import { PlusIcon } from '@phosphor-icons/react/Plus';
import { profile } from '../examples/avatar.js';
import { Demo as SelectiveUndo } from './demos/SelectiveUndo.js';
import { Demo as SharedFraming } from './demos/SharedFraming.js';
import {
  labels,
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
  preview,
  PreviewCards,
} from './PreviewCards.js';
import { prints } from './prints.js';

const buttons = preview(
  'Button',
  <div className="nkzw-row">
    <Button icon={<PlusIcon />}>Add</Button>
    <Button icon={<CheckIcon />} tone="success">
      Approve
    </Button>
  </div>,
);

const avatars = preview(
  'Avatar',
  <div className="overview-avatars">
    <Avatar name="Hana Ito" size="large" variant="color" />
    <Avatar {...profile} size="large" />
    <Avatar name="Jun Park" size="large" variant="color" />
  </div>,
);

const switches = preview(
  'Switch',
  <div className="nkzw-stack">
    <Switch checked label="Mentions" onChange={() => {}} />
    <Switch checked={false} label="Replies" onChange={() => {}} />
  </div>,
);

const slider = preview('Slider', <Slider label="Volume" onChange={() => {}} unit="%" value={68} />);

const rankedBars = preview(
  'RankedBars',
  <RankedBars
    descending
    items={[
      { label: 'Inline', value: 47 },
      { label: 'Worker', value: 35 },
      { label: 'Cached', value: 14 },
    ]}
    title="Build time"
    unit="ms"
  />,
);

const holo = preview('Holo', <Holo mode="static">Apollo</Holo>);

const previews = [
  buttons,
  tags,
  textEditing,
  avatars,
  switches,
  slider,
  rankedBars,
  codeBlock,
  tree,
  cardStack,
  preview(
    'StackedArea',
    <StackedArea
      labels={labels}
      series={[
        {
          name: 'Heap',
          values: [5, 7, 9, 15, 10, 11, 16, 15, 19, 24, 12, 16, 18, 23, 24, 16],
        },
        {
          color: 'light-dark(#9364d3, #cba2ff)',
          name: 'Cache',
          values: [1, 2, 2, 4, 6, 8, 9, 8, 10, 12, 13, 15, 17, 16, 17, 19],
        },
      ]}
      title="Memory"
      unit="MB"
    />,
  ),
  imageAccent,
  scrubber,
  linkedExploration,
  explodedView,
  preview(
    'Histogram',
    <Histogram
      bins={13}
      title="Latency"
      unit="ms"
      values={[
        1, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 7, 7, 7,
        7, 7, 8, 8, 8, 9, 9, 9, 9, 10, 10, 10, 11, 11, 12, 13,
      ]}
    />,
  ),
  interactiveEquation,
  preview(
    'ImageAtmosphere',
    <ImageAtmosphere src={prints[4].src} variant="light">
      <img alt="" src={prints[4].src} />
    </ImageAtmosphere>,
  ),
  directManipulation,
  preview(
    'ElasticBudget',
    <ElasticBudget
      items={[{ label: 'CPU' }, { label: 'Memory' }, { label: 'Storage' }]}
      label="Capacity"
      onChange={() => {}}
      value={[20, 32, 48]}
      variant="mix"
    />,
  ),
  preview('SelectiveUndo', <SelectiveUndo disabled={false} variant="map" />),
  preview('SharedFraming', <SharedFraming disabled={false} portrait={0.5625} variant="focus" />),
  generativeMark,
  holo,
];

export function Overview({ appearance, density }: { appearance: string; density: string }) {
  return (
    <div className="overview">
      <h1>Components</h1>
      <PreviewCards appearance={appearance} density={density} previews={previews} />
    </div>
  );
}
