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
import { example, pick } from './example.js';
export const additions = {
  AnimatedNumber: example(
    'AnimatedNumber',
    { duration: pick('auto', 0, 160, 320, 640), variant: pick('count', 'slide', 'fade') },
    (props) => <AnimatedNumberDemo {...props} />,
    [
      ['Count', { variant: 'count' }],
      ['Slide', { variant: 'slide' }],
      ['Fade', { variant: 'fade' }],
    ],
  ),
  Breadcrumbs: example(
    'Breadcrumbs',
    { label: 'Breadcrumbs', nested: true, project: 'Studio' },
    (props) => <BreadcrumbsDemo {...props} />,
    [
      ['Project', { label: 'Project path', nested: false }],
      ['Section', { label: 'Section path' }],
    ],
  ),
  CardStack: example(
    'CardStack',
    { arrangement: pick('fan', 'deck', 'row'), controls: true, rowPreview: true },
    (props) => <CardStackDemo {...props} />,
    [
      ['Fan', { arrangement: 'fan' }],
      ['Deck', { arrangement: 'deck' }],
      ['Row', { arrangement: 'row' }],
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
      ['Single file', { files: 'single' }],
      ['File tabs', {}],
    ],
  ),

  ComparisonLens: example(
    'ComparisonLens',
    { size: pick(40, 24, 60), variant: pick('circle', 'squircle', 'split') },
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
      label: 'Files',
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
  DataTable: example(
    'DataTable',
    { download: true, label: 'Build times' },
    (props) => <DataTableDemo {...props} />,
    [
      ['With download', {}],
      ['Table only', { download: false }],
    ],
  ),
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
    { disabled: false, step: pick(1, 5, 15), variant: pick('handle', 'filmstrip') },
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
      ['Trailing', { caret: 'end', defaultOpen: false }],
      ['Accordion', { accordion: true }],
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
      defaultSeparation: pick(100, 75, 50, 25, 0),
      duration: pick(1350, 600, 2400, 0),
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
      ['Centered', { layout: 'center' }],
      ['Columns', { layout: 'columns' }],
    ],
  ),
  GenerativeMark: example(
    'GenerativeMark',
    { seed: 'Blue hour', size: pick(128, 80, 176), variant: pick('engraved', 'orbit', 'petals') },
    (props) => <GenerativeMarkDemo {...props} />,
    [
      ['Engraved', { variant: 'engraved' }],
      ['Orbit', { variant: 'orbit' }],
      ['Petals', { variant: 'petals' }],
    ],
  ),
  Header: example(
    'Header',
    { align: pick('center', 'end', 'start'), github: true },
    (props) => <HeaderDemo {...props} />,
    [
      ['Centered', {}],
      ['Right aligned', { align: 'end' }],
      ['Beside the logo', { align: 'start' }],
    ],
  ),
  Histogram: example(
    'Histogram',
    {
      bins: pick(12, 6, 8, 16),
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
      ['Contained', { fit: 'contain' }],
      ['Fallback', { missing: true }],
    ],
  ),
  ImageAccent: example(
    'ImageAccent',
    { fallback: pick('blue', 'pink', 'green'), strategy: pick('dominant', 'vibrant', 'center') },
    (props) => <ImageAccentDemo {...props} />,
    [
      ['Dominant', { strategy: 'dominant' }],
      ['Vibrant', { strategy: 'vibrant' }],
      ['Center', { strategy: 'center' }],
    ],
  ),
  ImageAtmosphere: example(
    'ImageAtmosphere',
    { swatches: true, variant: pick('wash', 'light') },
    (props) => <ImageAtmosphereDemo {...props} />,
    [
      ['Pigment wash', {}],
      ['Light spill', { variant: 'light' }],
    ],
  ),
  InteractiveEquation: example(
    'InteractiveEquation',
    { target: pick(20, 10, 30, 40), variant: pick('inline', 'curve') },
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
      ['Filterable', { searchable: true }],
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
    { disabled: false, label: 'Projects', mode: pick('pages', 'load-more') },
    (props) => <PaginationDemo {...props} />,
    [
      ['Pages', { label: 'Project pages' }],
      ['Load more', { mode: 'load-more' }],
    ],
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
      ['Above', { label: 'Options', side: 'top' }],
      ['Disabled', { disabled: true }],
    ],
  ),
  Progress: example(
    'Progress',
    { indeterminate: false, label: 'Export', showValue: true, value: pick(65, 0, 25, 50, 100) },
    (props) => <ProgressDemo {...props} />,
    [
      ['Determinate', {}],
      ['Indeterminate', { indeterminate: true }],
      ['Complete', { value: 100 }],
    ],
  ),
  RadioGroup: example(
    'RadioGroup',
    { descriptions: true, disabled: false, label: 'Who has access?' },
    (props) => <RadioGroupDemo {...props} />,
    [
      ['With descriptions', {}],
      ['Compact', { descriptions: false }],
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
      limit: pick(64, 96, 48, 80),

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
      step: pick(1, 4, 8),
      unit: 'px',
      variant: pick('chip', 'underline', 'stepper'),
    },
    (props) => <ScrubberDemo {...props} />,
    [
      ['Chip', { variant: 'chip' }],
      ['Underline', { variant: 'underline' }],
      ['Stepper', { variant: 'stepper' }],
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
      ['Plain', { icon: false }],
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
    { disabled: false, inline: false, label: 'Spacing', numberField: true, step: pick(4, 1, 8) },
    (props) => <SliderDemo {...props} />,
    [
      ['Number field', {}],
      ['Value', { numberField: false }],
      ['Inline', { inline: true }],
    ],
  ),
  SortableTable: example(
    'SortableTable',
    { descending: false, label: 'Files', sort: pick('name', 'size') },
    (props) => <SortableTableDemo {...props} />,
    [
      ['Alphabetical', {}],
      ['Largest first', { descending: true, sort: 'size' }],
    ],
  ),
  SplitButton: example(
    'SplitButton',
    { disabled: false, label: 'Export PDF', menuLabel: 'Other formats' },
    (props) => <SplitButtonDemo {...props} />,
    [
      ['Export', {}],
      ['Disabled', { disabled: true }],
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
    { label: 'Calendar view', variant: pick('segmented', 'underline'), wide: false },
    (props) => <TabListDemo {...props} />,
    [
      ['Compact', {}],
      ['Full width', { wide: true }],
      ['Underline', { variant: 'underline' }],
    ],
  ),
  Tabs: example(
    'Tabs',
    { label: 'Workspace', variant: pick('segmented', 'underline'), wide: true },
    (props) => <TabsDemo {...props} />,
    [
      ['Equal width', {}],
      ['Underline', { variant: 'underline' }],
      ['Narrow', { wide: false }],
    ],
  ),
  Toolbar: example(
    'Toolbar',
    { align: pick('between', 'start', 'center', 'end'), label: 'Zoom controls' },
    (props) => <ToolbarDemo {...props} />,
    [
      ['Spread', {}],
      ['Grouped', { align: 'start' }],
    ],
  ),
  Tree: example(
    'Tree',
    { counts: true, expanded: true, rootLabel: 'Studio' },
    (props) => <TreeDemo {...props} />,
    [
      ['Expanded', {}],
      ['Collapsed', { expanded: false }],
    ],
  ),
  ValidationSummary: example(
    'ValidationSummary',
    { requiredEmail: true, title: 'Check these fields' },
    (props) => <ValidationSummaryDemo {...props} />,
    [
      ['Two fields', {}],
      ['Name only', { requiredEmail: false }],
    ],
  ),
};
