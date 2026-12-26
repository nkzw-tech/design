import { DataTable, Disclosure, Holo, Image } from '@nkzw/design';
import { CodeBlock } from '@nkzw/design/code-block';
import { Header, Footer } from '@nkzw/design/site';
import { Demo as AdaptiveSelectDemo } from './demos/AdaptiveSelect.js';
import { Demo as AnimatedNumberDemo } from './demos/AnimatedNumber.js';
import { Demo as BreadcrumbsDemo } from './demos/Breadcrumbs.js';
import { Demo as CardStackDemo } from './demos/CardStack.js';
import { Demo as ChangeChartDemo } from './demos/ChangeChart.js';
import { Demo as CodeBlockDemo } from './demos/CodeBlock.js';
import { Demo as ComparisonLensDemo } from './demos/ComparisonLens.js';
import { Demo as DataGridDemo } from './demos/DataGrid.js';
import { Demo as DataTableDemo } from './demos/DataTable.js';
import { Demo as DatePickerDemo } from './demos/DatePicker.js';
import { Demo as DirectManipulationDemo } from './demos/DirectManipulation.js';
import { Demo as DisclosureDemo } from './demos/Disclosure.js';
import { Demo as ElasticBudgetDemo } from './demos/ElasticBudget.js';
import { Demo as EmptyStateDemo } from './demos/EmptyState.js';
import { Demo as ExpandableSurfaceDemo } from './demos/ExpandableSurface.js';
import { Demo as ExplodedViewDemo } from './demos/ExplodedView.js';
import { Demo as FileUploadDemo } from './demos/FileUpload.js';
import { Demo as FilterInputDemo } from './demos/FilterInput.js';
import { Demo as FooterDemo } from './demos/Footer.js';
import { Demo as GenerativeMarkDemo } from './demos/GenerativeMark.js';
import { Demo as HeaderDemo } from './demos/Header.js';
import { Demo as HistogramDemo } from './demos/Histogram.js';
import { Demo as ImageDemo } from './demos/Image.js';
import { Demo as ImageAccentDemo } from './demos/ImageAccent.js';
import { Demo as ImageAtmosphereDemo } from './demos/ImageAtmosphere.js';
import { Demo as InteractiveEquationDemo } from './demos/InteractiveEquation.js';
import { Demo as KeyboardShortcutsDemo } from './demos/KeyboardShortcuts.js';
import { Demo as LineChartDemo } from './demos/LineChart.js';
import { Demo as LinkedExplorationDemo } from './demos/LinkedExploration.js';
import { Demo as MultiSelectDemo } from './demos/MultiSelect.js';
import { Demo as NoticeDemo } from './demos/Notice.js';
import { Demo as PageHeaderDemo } from './demos/PageHeader.js';
import { Demo as PaginationDemo } from './demos/Pagination.js';
import { Demo as PopoverDemo } from './demos/Popover.js';
import { Demo as ProgressDemo } from './demos/Progress.js';
import { Demo as RadioGroupDemo } from './demos/RadioGroup.js';
import { Demo as RankedBarsDemo } from './demos/RankedBars.js';
import { Demo as ScatterPlotDemo } from './demos/ScatterPlot.js';
import { Demo as ScrubberDemo } from './demos/Scrubber.js';
import { Demo as SearchDemo } from './demos/Search.js';
import { Demo as SearchFieldDemo } from './demos/SearchField.js';
import { Demo as SelectiveUndoDemo } from './demos/SelectiveUndo.js';
import { Demo as SharedFramingDemo } from './demos/SharedFraming.js';
import { Demo as SideSheetDemo } from './demos/SideSheet.js';
import { Demo as SliderDemo } from './demos/Slider.js';
import { Demo as SortableTableDemo } from './demos/SortableTable.js';
import { Demo as SplitButtonDemo } from './demos/SplitButton.js';
import { Demo as StackedAreaDemo } from './demos/StackedArea.js';
import { Demo as TabListDemo } from './demos/TabList.js';
import { Demo as TabsDemo } from './demos/Tabs.js';
import { Demo as ToolbarDemo } from './demos/Toolbar.js';
import { Demo as TreeDemo } from './demos/Tree.js';
import { Demo as ValidationSummaryDemo } from './demos/ValidationSummary.js';
import { example, pick, scrub } from './example.js';
import {
  ChannelTabs,
  DeliveryButton,
  FormattingToolbar,
  Quantity,
  AnimatedReading,
  ReleaseTabs,
  Resolution,
  Reviewers,
  SharingToolbar,
  ViewTabs,
} from './Gallery.js';
import { ChangedFiles, Notebook, PinFile } from './PathPreview.js';
import { prints } from './prints.js';
export const additions = {
  AdaptiveSelect: example(
    'AdaptiveSelect',
    { disabled: false, overflow: pick('promote', 'order', 'menu'), wide: true },
    (props) => <AdaptiveSelectDemo {...props} />,
    [
      ['Promote selection', {}],
      [
        'Keep order',
        () => <AdaptiveSelectDemo disabled={false} initialFinish="aurora" overflow="order" wide />,
      ],
      [
        'Single menu',
        () => <AdaptiveSelectDemo disabled={false} initialFinish="prism" overflow="menu" wide />,
      ],
    ],
    { minWidth: 128, previewWidth: 320 },
  ),
  AnimatedNumber: example(
    'AnimatedNumber',
    { duration: pick('auto', 0, 160, 320, 640), variant: pick('count', 'slide', 'fade') },
    (props) => <AnimatedNumberDemo {...props} />,
    [
      ['Count', { variant: 'count' }],
      ['Slide', () => <AnimatedReading />],
      ['Fade', () => <AnimatedReading temperature />],
    ],
  ),
  Breadcrumbs: example(
    'Breadcrumbs',
    { nested: true, project: 'Studio' },
    (props) => <BreadcrumbsDemo {...props} />,
    [
      ['Project', { nested: false, project: 'Atlas' }],
      ['Section', {}],
    ],
  ),
  CardStack: example(
    'CardStack',
    { arrangement: pick('fan', 'deck', 'row'), controls: true, rowPreview: true },
    (props) => <CardStackDemo {...props} />,
    [
      ['Fan', { arrangement: 'fan' }],
      ['Deck', () => <CardStackDemo arrangement="deck" controls initialIndex={5} />],
      ['Row', () => <CardStackDemo arrangement="row" controls initialIndex={2} rowPreview />],
    ],
  ),
  ChangeChart: example(
    'ChangeChart',
    {
      dataTable: pick('disclosure', 'inline', 'none'),
      lowerIsBetter: true,
      title: 'Build time',
      unit: 'ms',
    },
    (props, _, live) => <ChangeChartDemo {...props} dataTable={live ? props.dataTable : 'none'} />,
    [
      ['Lower is better', {}],
      ['Higher is better', { lowerIsBetter: false, title: 'Throughput', unit: 'MB/s' }],
    ],
  ),
  CodeBlock: example(
    'CodeBlock',
    { files: pick('multiple', 'single', 'plain'), ligatures: true },
    (props) => <CodeBlockDemo {...props} />,
    [
      [
        'Single file',
        () => <CodeBlock code={'export const double = (n: number) => n * 2;'} name="math.ts" />,
      ],
      ['File tabs', {}],
    ],
  ),

  ComparisonLens: example(
    'ComparisonLens',
    {
      size: scrub(40, { max: 60, min: 24, unit: '%' }),
      variant: pick('circle', 'squircle', 'split'),
    },
    (props) => <ComparisonLensDemo {...props} />,
    [
      ['Circle', { variant: 'circle' }],
      ['Squircle', { variant: 'squircle' }],
      ['Split', { variant: 'split' }],
    ],
  ),
  DataGrid: example(
    'DataGrid',
    {
      customizeColumns: true,
      details: true,
      draggable: true,
      editable: true,
      filterPlacement: pick('toolbar', 'header', 'none'),
      selectable: true,
    },
    (props) => <DataGridDemo {...props} />,
    [
      ['Drag handles and details', { customizeColumns: false, editable: false, selectable: false }],
      [
        'Column filters',
        {
          details: false,
          draggable: false,
          editable: false,
          filterPlacement: 'header',
          selectable: false,
        },
      ],
    ],
  ),
  DataTable: example('DataTable', { download: true }, (props) => <DataTableDemo {...props} />, [
    ['With download', {}],
    [
      'Table only',
      () => (
        <DataTable
          columns={['Format', 'Size', 'Savings', 'Encode']}
          label="Image sizes"
          rows={[
            ['PNG', '205 KB', '—', '12 ms'],
            ['JPEG', '123 KB', '40%', '8 ms'],
            ['WebP', '82 KB', '60%', '24 ms'],
            ['AVIF', '64 KB', '69%', '76 ms'],
          ]}
        />
      ),
    ],
  ]),
  DatePicker: example(
    'DatePicker',
    { disabled: false, label: 'Start date', range: true },
    (props) => <DatePickerDemo {...props} />,
    [
      ['Single date', { label: 'Due date', range: false }],
      ['Date range', {}],
    ],
  ),
  DirectManipulation: example(
    'DirectManipulation',
    {
      disabled: false,
      step: scrub(1, { max: 15, min: 1, unit: ' min' }),
      variant: pick('handle', 'filmstrip'),
    },
    (props) => <DirectManipulationDemo {...props} />,
    [
      ['Move the sun', {}],
      ['Filmstrip', { variant: 'filmstrip' }],
    ],
  ),
  Disclosure: example(
    'Disclosure',
    { accordion: false, caret: pick('start', 'end'), defaultOpen: true, title: 'Workspace access' },
    (props) => <DisclosureDemo {...props} />,
    [
      ['Leading', {}],
      [
        'Trailing',
        () => (
          <Disclosure caret="end" detail="18 MB" title="Download options">
            Includes the original images and a PDF.
          </Disclosure>
        ),
      ],
      ['Accordion', { accordion: true, title: 'Team members' }],
    ],
  ),
  ElasticBudget: example(
    'ElasticBudget',
    { disabled: false, variant: pick('sliders', 'mix') },
    (props) => <ElasticBudgetDemo {...props} />,
    [
      ['Linked sliders', {}],
      ['Mixing pad', { variant: 'mix' }],
    ],
  ),
  EmptyState: example(
    'EmptyState',
    {
      actionLabel: 'New project',
      icon: true,
      message: 'Create a project to get started.',
      title: 'No projects',
    },
    (props) => <EmptyStateDemo {...props} />,
    [
      ['First use', {}],
      [
        'No matches',
        {
          actionLabel: 'Clear search',
          icon: false,
          message: 'Try a different search.',
          title: 'No matches',
        },
      ],
    ],
  ),

  ExpandableSurface: example(
    'ExpandableSurface',
    { backLabel: 'Collection', expanded: false, variant: pick('folio', 'panorama') },
    (props) => <ExpandableSurfaceDemo {...props} />,
    [
      ['Folio', { expanded: true }],
      ['Panorama', { expanded: true, variant: 'panorama' }],
    ],
  ),
  ExplodedView: example(
    'ExplodedView',
    {
      controls: true,
      defaultSeparation: scrub(100, { max: 100, pixelsPerStep: 2, unit: '%' }),
      duration: scrub(1350, { max: 2400, step: 50, unit: ' ms' }),
      variant: pick('depth', 'spread'),
    },
    (props) => <ExplodedViewDemo {...props} />,
    [
      ['In depth', {}],
      ['Side by side', { variant: 'spread' }],
    ],
  ),
  FileUpload: example(
    'FileUpload',
    { accept: pick('all', 'images'), disabled: false, label: 'Drop a file here' },
    (props) => <FileUploadDemo {...props} />,
    [
      ['Any file', {}],
      ['Images', { accept: 'images', label: 'Drop an image here' }],
    ],
  ),
  FilterInput: example(
    'FilterInput',
    { disabled: false, iconOnly: false, label: 'Status' },
    (props) => <FilterInputDemo {...props} />,
    [
      ['Label', {}],
      ['Icon', { iconOnly: true }],
    ],
  ),
  Footer: example(
    'Footer',
    { github: true, layout: pick('inline', 'center', 'columns') },
    (props) => <FooterDemo {...props} />,
    [
      ['Inline', {}],
      [
        'Centered',
        () => (
          <Footer brand={<a href="https://cpojer.net">Christoph Nakazawa</a>} layout="center">
            <a href="https://cpojer.net">Writing</a>
            <a href="https://nakazawa.tech">Nakazawa Tech</a>
          </Footer>
        ),
      ],
      [
        'Columns',
        () => (
          <Footer
            brand={
              <a href="https://nakazawa.tech" style={{ whiteSpace: 'nowrap' }}>
                <Holo>Nakazawa Tech</Holo>
              </a>
            }
            github="https://github.com/nkzw-tech"
            layout="columns"
            secondary={
              <>
                <a href="https://fbtee.dev">fbtee</a>
                <a href="https://fate.technology">fate</a>
              </>
            }
          >
            <a href="https://design.nakazawa.tech">Apollo</a>
            <a href="https://cpojer.net">Writing</a>
          </Footer>
        ),
      ],
    ],
  ),
  GenerativeMark: example(
    'GenerativeMark',
    {
      seed: 'Blue hour',
      size: scrub(128, { max: 176, min: 80, step: 4, unit: 'px' }),
      variant: pick('engraved', 'orbit', 'petals'),
    },
    (props) => <GenerativeMarkDemo {...props} />,
    [
      ['Engraved', { variant: 'engraved' }],
      ['Orbit', { seed: 'Nightfall', variant: 'orbit' }],
      ['Petals', { seed: 'Orchard', variant: 'petals' }],
    ],
  ),
  Header: example(
    'Header',
    { align: pick('center', 'end', 'start'), github: true },
    (props) => <HeaderDemo {...props} />,
    [
      ['Centered', {}],
      [
        'Right aligned',
        () => (
          <Header
            align="end"
            brand={
              <a href="https://fbtee.dev" style={{ whiteSpace: 'nowrap' }}>
                <Holo>fbtee</Holo>
              </a>
            }
            github="https://github.com/nkzw-tech/fbtee"
          >
            <a href="https://fbtee.dev/#example">Example</a>
            <a href="https://fbtee.dev/#getting-started">Get started</a>
            <a href="https://fbtee.dev/#app-setup">Usage guide</a>
          </Header>
        ),
      ],
      [
        'Beside the logo',
        () => (
          <Header
            align="start"
            brand={
              <a href="https://nakazawa.tech" style={{ whiteSpace: 'nowrap' }}>
                <Holo>Nakazawa Tech</Holo>
              </a>
            }
          >
            <a href="https://design.nakazawa.tech">Apollo</a>
            <a href="https://fate.technology">fate</a>
            <a href="https://fbtee.dev">fbtee</a>
          </Header>
        ),
      ],
    ],
  ),
  Histogram: example(
    'Histogram',
    {
      bins: scrub(12, { max: 16, min: 6 }),
      dataTable: pick('disclosure', 'inline', 'none'),

      title: 'Response time',
      unit: 'ms',
    },
    (props, _, live) => <HistogramDemo {...props} dataTable={live ? props.dataTable : 'none'} />,
    [
      ['Fine bins', {}],
      ['Coarse bins', { bins: 6 }],
    ],
  ),
  Image: example(
    'Image',
    {
      alt: 'Christoph Nakazawa',
      aspectRatio: pick('16 / 9', '1 / 1', '4 / 3'),
      caption: true,
      fit: pick('cover', 'contain'),
      missing: false,
    },
    (props) => <ImageDemo {...props} />,
    [
      ['Cover', {}],
      [
        'Contained',
        () => (
          <Image
            alt="Nightfall"
            aspectRatio="16 / 9"
            caption="Nightfall"
            fit="contain"
            src={prints[0].src}
          />
        ),
      ],
      ['Fallback', { alt: 'Winter collection', missing: true }],
    ],
  ),
  ImageAccent: example(
    'ImageAccent',
    { strategy: pick('dominant', 'vibrant', 'center') },
    (props) => <ImageAccentDemo {...props} />,
    [
      ['Dominant', { strategy: 'dominant' }],
      ['Vibrant', () => <ImageAccentDemo initialIndex={2} strategy="vibrant" />],
      ['Center', () => <ImageAccentDemo initialIndex={5} strategy="center" />],
    ],
  ),
  ImageAtmosphere: example(
    'ImageAtmosphere',
    { swatches: true, variant: pick('wash', 'light') },
    (props) => <ImageAtmosphereDemo {...props} />,
    [
      ['Pigment wash', {}],
      ['Light spill', () => <ImageAtmosphereDemo initialIndex={0} swatches variant="light" />],
    ],
  ),
  InteractiveEquation: example(
    'InteractiveEquation',
    { target: scrub(20, { max: 40, min: 10, unit: ' s' }), variant: pick('inline', 'curve') },
    (props) => <InteractiveEquationDemo {...props} />,
    [
      ['Inline', {}],
      ['On the curve', { variant: 'curve' }],
    ],
  ),
  KeyboardShortcuts: example(
    'KeyboardShortcuts',
    { label: 'Shortcuts', searchable: true, title: 'Keyboard shortcuts' },
    (props) => <KeyboardShortcutsDemo {...props} />,
    [
      ['Searchable', {}],
      ['List', { label: 'Show keys', searchable: false }],
    ],
  ),
  LineChart: example(
    'LineChart',
    {
      compare: false,
      dataTable: pick('disclosure', 'inline', 'none'),
      title: 'Build time',
      unit: 'ms',
    },
    (props, _, live) => <LineChartDemo {...props} dataTable={live ? props.dataTable : 'none'} />,
    [
      ['One run', {}],
      ['Compare runs', { compare: true }],
    ],
  ),
  LinkedExploration: example(
    'LinkedExploration',
    { defaultPinned: false, operations: true },
    (props) => <LinkedExplorationDemo {...props} />,
    [
      ['Crosshair', {}],
      ['Pinned crosshair', { defaultPinned: true }],
    ],
  ),
  MultiSelect: example(
    'MultiSelect',
    { clearLabel: 'Clear selection', disabled: false, label: 'Projects', searchable: false },
    (props) => <MultiSelectDemo {...props} />,
    [
      ['List', {}],
      ['Filterable', () => <Reviewers />],
    ],
  ),
  Notice: example(
    'Notice',
    {
      message: 'Your draft is still available.',
      retry: true,
      title: 'Save failed',
      tone: pick('danger', 'success', 'neutral', 'note', 'warning'),
    },
    (props) => <NoticeDemo {...props} />,
    [
      ['Error', {}],
      [
        'Success',
        { message: 'Your team has access.', retry: false, title: 'Changes saved', tone: 'success' },
      ],
      [
        'Neutral',
        { message: 'Only you can see this.', retry: false, title: 'Draft', tone: 'neutral' },
      ],
    ],
  ),
  PageHeader: example(
    'PageHeader',
    { count: true, description: false, divider: true, title: 'Projects' },
    (props) => <PageHeaderDemo {...props} />,
    [
      ['Compact', {}],
      ['Project', { count: false, description: true, title: 'Studio' }],
    ],
  ),
  Pagination: example(
    'Pagination',
    { disabled: false, mode: pick('pages', 'load-more'), scrubbable: true },
    (props) => <PaginationDemo {...props} />,
    [
      ['Pages', {}],
      ['Load more', { mode: 'load-more' }],
    ],
  ),
  Path: example(
    'Path',
    {
      abbreviateHome: true,
      focusable: true,
      inline: false,
      path: '~/Projects/studio/packages/editor/src/CommandMenu.tsx',
      reveal: pick('inline', 'above'),
      shortening: pick('parent-first', 'fish', 'middle-ellipsis'),
    },
    (props, _, live) =>
      live ? <ChangedFiles {...props} /> : <Notebook shortening={props.shortening} />,
    [
      ['Parent first', { shortening: 'parent-first' }],
      ['Fish', { shortening: 'fish' }],
      ['Middle ellipsis', { shortening: 'middle-ellipsis' }],
      ['Inline button', () => <PinFile />],
    ],
    { previewWidth: 472 },
  ),
  Popover: example(
    'Popover',
    {
      align: pick('start', 'center', 'end'),
      disabled: false,
      label: 'Filters',
      side: pick('bottom', 'top', 'left', 'right'),
      title: 'Filter projects',
    },
    (props) => <PopoverDemo {...props} />,
    [
      ['Below', {}],
      ['Above', { label: 'View options', side: 'top', title: 'Visible projects' }],
      ['Disabled', { disabled: true, label: 'Sort' }],
    ],
  ),
  Progress: example(
    'Progress',
    {
      indeterminate: false,
      label: 'Export',
      showValue: true,
      value: scrub(65, { max: 100, pixelsPerStep: 2, unit: '%' }),
    },
    (props) => <ProgressDemo {...props} />,
    [
      ['Determinate', {}],
      ['Indeterminate', { indeterminate: true, label: 'Syncing files' }],
      ['Complete', { label: 'Import complete', value: 100 }],
    ],
  ),
  RadioGroup: example(
    'RadioGroup',
    { descriptions: true, disabled: false, label: 'Who has access?' },
    (props) => <RadioGroupDemo {...props} />,
    [
      ['With descriptions', {}],
      ['Compact', () => <Resolution />],
    ],
  ),
  RankedBars: example(
    'RankedBars',
    {
      dataTable: pick('disclosure', 'inline', 'none'),
      descending: false,
      title: 'Build time',
      unit: 'ms',
    },
    (props, _, live) => <RankedBarsDemo {...props} dataTable={live ? props.dataTable : 'none'} />,
    [
      ['Fastest first', {}],
      ['Slowest first', { descending: true }],
    ],
  ),
  ScatterPlot: example(
    'ScatterPlot',
    {
      dataTable: pick('disclosure', 'inline', 'none'),
      limit: scrub(64, { max: 96, min: 48 }),
      title: 'Peak memory',
      unit: 'MB',
    },
    (props, _, live) => <ScatterPlotDemo {...props} dataTable={live ? props.dataTable : 'none'} />,
    [
      ['Tight budget', {}],
      ['More memory', { limit: 96 }],
    ],
  ),
  Scrubber: example(
    'Scrubber',
    {
      disabled: false,
      step: scrub(1, { max: 8, min: 1 }),
      unit: 'px',
      variant: pick('chip', 'underline', 'stepper'),
    },
    (props) => <ScrubberDemo {...props} />,
    [
      ['Chip', { variant: 'chip' }],
      ['Underline', () => <Quantity />],
      ['Stepper', () => <Quantity seats />],
    ],
  ),
  Search: example(
    'Search',
    {
      applyOn: pick('change', 'done'),
      disabled: false,
      initialFilter: pick('status', 'lines'),
      label: 'Search or add a filter',
    },
    (props) => <SearchDemo {...props} key={props.initialFilter} />,
    [
      ['Apply on change', {}],
      ['Apply on Done', { applyOn: 'done', initialFilter: 'lines' }],
    ],
  ),
  SearchField: example(
    'SearchField',
    { disabled: false, icon: true, label: 'Find a project' },
    (props) => <SearchFieldDemo {...props} />,
    [
      ['With icon', {}],
      [
        'Plain',
        () => <SearchFieldDemo disabled={false} icon={false} label="Find a reviewer" people />,
      ],
    ],
  ),
  SelectiveUndo: example(
    'SelectiveUndo',
    { disabled: false, variant: pick('map', 'stack') },
    (props) => <SelectiveUndoDemo {...props} />,
    [
      ['On the picture', {}],
      ['Edit stack', { variant: 'stack' }],
    ],
  ),
  SharedFraming: example(
    'SharedFraming',
    { disabled: false, portrait: pick(0.5625, 0.75, 0.8), variant: pick('focus', 'pins') },
    (props) => <SharedFramingDemo {...props} />,
    [
      ['Shared focus', {}],
      ['Pin subjects', { variant: 'pins' }],
    ],
  ),
  SideSheet: example(
    'SideSheet',
    { mode: pick('overlay', 'docked'), side: pick('right', 'left'), title: 'Inspector' },
    (props) => <SideSheetDemo {...props} />,
    [
      ['Overlay', {}],
      ['Docked', { mode: 'docked' }],
    ],
  ),
  Slider: example(
    'Slider',
    {
      disabled: false,
      inline: false,
      label: 'Spacing',
      numberField: pick('default', 'number', 'scrubber'),
      step: scrub(4, { max: 8, min: 1, unit: 'px' }),
    },
    (props) => <SliderDemo {...props} />,
    [
      ['Default', {}],
      ['Number field', { label: 'Corner radius', numberField: 'number' }],
      ['Scrubber', { label: 'Blur', numberField: 'scrubber' }],
      ['Inline', { inline: true }],
    ],
  ),
  SortableTable: example(
    'SortableTable',
    { descending: false, sort: pick('name', 'size') },
    (props) => <SortableTableDemo {...props} />,
    [
      ['Alphabetical', {}],
      ['Largest first', { descending: true, sort: 'size' }],
    ],
  ),
  SplitButton: example(
    'SplitButton',
    { disabled: false, label: 'Export PDF' },
    (props) => <SplitButtonDemo {...props} />,
    [
      ['Export', {}],
      ['Delivery', () => <DeliveryButton />],
      ['Disabled', { disabled: true, label: 'Publish' }],
    ],
  ),
  StackedArea: example(
    'StackedArea',
    {
      dataTable: pick('disclosure', 'inline', 'none'),
      detail: false,
      title: 'Memory use',
      unit: 'MB',
    },
    (props, _, live) => <StackedAreaDemo {...props} dataTable={live ? props.dataTable : 'none'} />,
    [
      ['Two layers', {}],
      ['Three layers', { detail: true }],
    ],
  ),
  TabList: example(
    'TabList',
    { variant: pick('segmented', 'underline'), wide: true },
    (props) => <TabListDemo {...props} />,
    [
      ['Compact', () => <ViewTabs label="Message list" views={['Inbox', 'Sent', 'Drafts']} />],
      [
        'Full width',
        () => <ViewTabs label="Project sections" views={['Overview', 'Activity', 'Files']} wide />,
      ],
      ['Underline', { variant: 'underline', wide: false }],
    ],
  ),
  Tabs: example(
    'Tabs',
    { variant: pick('segmented', 'underline'), wide: true },
    (props) => <TabsDemo {...props} />,
    [
      ['Equal width', {}],
      ['Underline', () => <ChannelTabs />],
      ['Narrow', () => <ReleaseTabs />],
    ],
  ),
  Toolbar: example(
    'Toolbar',
    { align: pick('between', 'start', 'center', 'end') },
    (props) => <ToolbarDemo {...props} />,
    [
      ['Formatting', () => <FormattingToolbar />],
      ['Zoom', { align: 'center' }],
      ['Sharing', () => <SharingToolbar />],
    ],
  ),
  Tree: example(
    'Tree',
    { counts: true, expanded: true, rootLabel: 'Studio', selectBranches: true },
    (props) => <TreeDemo {...props} />,
    [
      ['Expanded', {}],
      ['Collapsed', { counts: false, expanded: false, rootLabel: 'Downloads' }],
    ],
  ),
  ValidationSummary: example(
    'ValidationSummary',
    { requiredEmail: true, title: 'Check these fields' },
    (props) => <ValidationSummaryDemo {...props} />,
    [
      ['Two fields', {}],
      ['Name only', { requiredEmail: false, title: 'Add a display name' }],
    ],
  ),
};
