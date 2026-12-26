import type { Accent, Shape } from '@nkzw/design';
import { AdaptiveSelect, Box, Button, Field, Switch, Textarea, TextField } from '@nkzw/design';
import { Scrubber, type ScrubberProps } from '@nkzw/design/scrubber';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { componentInfo, label } from './componentInfo.js';
import { Code, Reference } from './Usage.js';

type Value = string | boolean | number;
type Option = { options: ReadonlyArray<string | number> };
type Range = Pick<ScrubberProps, 'min' | 'pixelsPerStep' | 'step' | 'unit'> & { max: number };
type Numeric = { initial: number; range: Range };
type Controls = Record<string, Value | Option | Numeric>;
type Values<C extends Controls> = {
  [K in keyof C]: C[K] extends Option
    ? C[K]['options'][number]
    : C[K] extends Numeric
      ? C[K]['initial']
      : C[K] extends boolean
        ? boolean
        : C[K] extends number
          ? number
          : string;
};
export function pick<const T extends ReadonlyArray<string | number>>(...options: T) {
  return { options };
}

export function scrub(initial: number, range: Range) {
  return { initial, range };
}

function NumericProperty(props: ScrubberProps) {
  return (
    <div className="numeric-property nkzw-row nkzw-between">
      <span className="nkzw-label">{props.label}</span>
      <Scrubber {...props} />
    </div>
  );
}

export type ComponentName =
  | 'Header'
  | 'Footer'
  | 'ExpandableSurface'
  | 'ImageAtmosphere'
  | 'DirectManipulation'
  | 'ElasticBudget'
  | 'SelectiveUndo'
  | 'SharedFraming'
  | 'ExplodedView'
  | 'InteractiveEquation'
  | 'LinkedExploration'
  | 'CardStack'
  | 'Path'
  | 'Scrubber'
  | 'AnimatedNumber'
  | 'ComparisonLens'
  | 'ImageAccent'
  | 'GenerativeMark'
  | 'CodeBlock'
  | 'Markdown'
  | Extract<keyof typeof import('@nkzw/design/charts'), Capitalize<string>>
  | 'CodeEditor'
  | 'MarkdownEditor'
  | 'EmojiPicker'
  | Exclude<
      Extract<keyof typeof import('@nkzw/design'), Capitalize<string>>,
      'TypeaheadDataSource' | 'TypeaheadDataSourceEntry'
    >;

type Example = ComponentName | 'Stack' | 'VStack';

// Keep the trigger anchored when a preview can grow during interaction.
const placement = {
  AdaptiveSelect: 'center',
  AnimatedNumber: 'center',
  Avatar: 'center',
  Badge: 'center',
  Box: 'top',
  Breadcrumbs: 'center',
  Button: 'center',

  Card: 'top',
  CardGrid: 'top',
  CardStack: 'center',
  ChangeChart: 'top',
  Checkbox: 'center',
  CodeBlock: 'top',
  CodeEditor: 'top',
  CommandPalette: 'top',
  ComparisonLens: 'center',
  CopyButton: 'top',
  DataGrid: 'top',
  DataTable: 'top',
  DatePicker: 'top',
  Dialog: 'center',
  DirectManipulation: 'center',
  Disclosure: 'top',
  DropdownMenu: 'top',
  ElasticBudget: 'center',
  EmojiPicker: 'center',
  EmptyState: 'top',
  ExpandableSurface: 'center',
  ExplodedView: 'center',
  Field: 'top',
  Fieldset: 'top',
  FileUpload: 'center',
  FilterInput: 'center',
  Footer: 'top',
  GenerativeMark: 'center',
  Grid: 'top',
  Header: 'center',
  Histogram: 'top',
  Holo: 'center',
  Image: 'top',
  ImageAccent: 'center',
  ImageAtmosphere: 'center',
  InteractiveEquation: 'top',
  KeyboardShortcuts: 'center',
  LineChart: 'top',
  LinkedExploration: 'center',
  Markdown: 'top',
  MarkdownEditor: 'top',
  MultiSelect: 'top',
  Note: 'top',
  Notice: 'top',
  Notification: 'top',
  NumberInput: 'center',
  Page: 'center',
  PageHeader: 'top',
  Pagination: 'top',
  Path: 'center',
  Popover: 'center',
  Progress: 'center',
  ProjectCard: 'top',
  RadioGroup: 'top',
  RankedBars: 'top',
  ScatterPlot: 'top',
  Scrubber: 'center',
  Search: 'top',
  SearchField: 'top',
  SegmentedControl: 'center',
  Select: 'center',
  SelectiveUndo: 'center',
  Settings: 'top',
  SharedFraming: 'center',
  Shimmer: 'top',
  SideSheet: 'top',
  Slider: 'center',
  SortableTable: 'top',
  SplitButton: 'center',
  StableLabel: 'center',
  Stack: 'top',
  StackedArea: 'top',
  Switch: 'center',
  TabList: 'center',
  Tabs: 'top',
  TagInput: 'top',
  Textarea: 'top',
  TextField: 'center',
  Toolbar: 'center',
  Tooltip: 'center',
  Tree: 'top',
  Typeahead: 'top',
  ValidationSummary: 'top',
  VStack: 'top',
} satisfies Record<Example, 'center' | 'top'>;

// Give exposed text one reading surface in both the gallery and live preview.
// Components with a surface of their own render directly on the canvas.
const textPreviews = new Set<Example>([
  'AnimatedNumber',
  'Badge',
  'Breadcrumbs',
  'CardStack',
  'Checkbox',
  'DatePicker',
  'ElasticBudget',
  'ExpandableSurface',
  'ExplodedView',
  'Field',
  'Fieldset',
  'Footer',
  'Header',
  'Holo',
  'Image',
  'InteractiveEquation',
  'LinkedExploration',
  'MultiSelect',
  'Note',
  'PageHeader',
  'Pagination',
  'Progress',
  'RadioGroup',
  'Scrubber',
  'SearchField',
  'SegmentedControl',
  'SelectiveUndo',
  'SharedFraming',
  'Slider',
  'Stack',
  'Switch',
  'TabList',
  'Tabs',
  'Toolbar',
  'ValidationSummary',
]);

// Only expose text that changes the rendered preview. Keep accessible names in the demo.
const visibleLabels: Partial<Record<Example, string>> = {
  DatePicker: 'Date label',
  Field: 'Field label',
  FileUpload: 'Drop prompt',
  FilterInput: 'Filter name',
  MultiSelect: 'Legend',
  Progress: 'Task',
  RadioGroup: 'Question',
  Search: 'Placeholder',
  SearchField: 'Placeholder',
  Slider: 'Setting',
};

export function example<Name extends Example, C extends Controls>(
  name: Name,
  controls: C,
  render: (
    values: Values<C>,
    set: <K extends keyof C>(key: K, value: Values<C>[K]) => void,
    live: boolean,
  ) => ReactNode,
  variants: ReadonlyArray<readonly [string, Partial<Values<NoInfer<C>>> | (() => ReactNode)]>,
  { minWidth = 200, previewWidth }: { minWidth?: number; previewWidth?: number } = {},
) {
  const Preview = textPreviews.has(name) ? Box : 'div';
  const initial = Object.fromEntries(
    Object.entries(controls).map(([key, value]) => [
      key,
      typeof value === 'object' ? ('initial' in value ? value.initial : value.options[0]) : value,
    ]),
  ) as Values<C>;
  function Variant({ preset, title }: { preset: (typeof variants)[number][1]; title: string }) {
    const [sample, setSample] = useState(() =>
      typeof preset === 'function' ? initial : { ...initial, ...preset },
    );
    return (
      <div aria-label={title} className="variant nkzw-stack" role="group">
        <Preview className="preview" data-demo={name}>
          {typeof preset === 'function'
            ? preset()
            : render(
                sample,
                (key, value) => setSample((current) => ({ ...current, [key]: value })),
                false,
              )}
        </Preview>
        <span className="variant-caption">{title}</span>
      </div>
    );
  }

  function Playground({
    accent,
    appearance,
    density,
    initialMarkdown,
    shape,
  }: {
    accent: Accent;
    appearance: string;
    density: string;
    initialMarkdown?: boolean;
    shape: Shape;
  }) {
    const [values, setValues] = useState(() =>
      initialMarkdown && name === 'MarkdownEditor' ? { ...initial, view: 'Markdown' } : initial,
    );
    const stage = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(previewWidth);
    const [available, setAvailable] = useState(previewWidth);
    useEffect(() => {
      if (!previewWidth || !stage.current) {
        return;
      }
      const observer = new ResizeObserver(([entry]) => {
        if (entry.contentRect.width > 0) {
          setAvailable(Math.floor(entry.contentRect.width));
        }
      });
      observer.observe(stage.current);
      return () => observer.disconnect();
    }, []);
    const [version, setVersion] = useState(0);
    const theme = { 'data-density': density, 'data-nkzw': appearance };
    function reset() {
      setValues(initial);
      setWidth(previewWidth);
      setVersion((n) => n + 1);
    }
    const set = (key: keyof C, value: Value) =>
      setValues((current) => ({ ...current, [key]: value }));
    return (
      <>
        <div
          aria-label="Variants"
          className="gallery"
          data-align={placement[name]}
          data-gallery={name}
          role="group"
          {...theme}
        >
          {variants.map(([title, preset]) => (
            <Variant key={title} preset={preset} title={title} />
          ))}
        </div>
        <section aria-labelledby="props-heading">
          <div className="nkzw-row nkzw-between">
            <h2 id="props-heading">Props</h2>
            <Button icon={<ArrowCounterClockwiseIcon />} onClick={reset} variant="quiet">
              Reset
            </Button>
          </div>
          <div className="editor">
            <div
              aria-label="Live preview"
              className="stage"
              data-align={placement[name]}
              data-component={name}
              ref={stage}
              role="group"
              {...theme}
            >
              <Preview
                className="demo preview"
                data-demo={name}
                key={version}
                style={width == null ? undefined : { width }}
              >
                {render(values, set, true)}
              </Preview>
            </div>
            <Box className="properties nkzw-stack">
              {width != null && available != null && (
                <NumericProperty
                  label="Preview width"
                  max={available}
                  min={Math.min(minWidth, available)}
                  onChange={setWidth}
                  pixelsPerStep={1}
                  unit="px"
                  value={Math.min(available, width)}
                />
              )}
              {Object.entries(controls).map(([key, control]) => {
                if (
                  (name === 'CardStack' && key === 'rowPreview' && values.arrangement !== 'row') ||
                  (name === 'CopyButton' && key === 'children' && values.iconOnly) ||
                  (name === 'Button' && key === 'children' && values.icon === 'icon-only') ||
                  (name === 'Image' && key === 'alt' && !values.caption) ||
                  (name === 'Image' && key === 'fit' && values.missing) ||
                  (name === 'Slider' &&
                    values.inline &&
                    (key === 'label' || key === 'numberField')) ||
                  (name === 'FilterInput' && key === 'label' && values.iconOnly) ||
                  (name === 'Pagination' && key === 'scrubbable' && values.mode === 'load-more') ||
                  (name === 'MarkdownEditor' && key === 'view')
                ) {
                  return null;
                }
                if (name === 'Markdown' && key === 'children') {
                  return (
                    <Field key={key} label="Source">
                      {(props) => (
                        <Textarea
                          {...props}
                          autoGrow={false}
                          onChange={(e) => set(key, e.currentTarget.value)}
                          rows={11}
                          value={String(values[key])}
                        />
                      )}
                    </Field>
                  );
                }
                const inactive =
                  (name === 'Progress' &&
                    (key === 'value' || key === 'showValue') &&
                    Boolean(values.indeterminate)) ||
                  (name === 'Note' && key === 'inlineTitle' && !values.title) ||
                  (name === 'MarkdownEditor' &&
                    (values.view === 'Markdown'
                      ? key === 'toolbar' || key === 'catalog'
                      : key === 'headingMarkers'));
                const value = values[key];
                const text =
                  key === 'label'
                    ? (visibleLabels[name] ?? 'Text')
                    : key === 'shortcut' && name === 'CommandPalette'
                      ? 'Keyboard trigger'
                      : key === 'shortcuts'
                        ? 'Show shortcuts'
                        : key === 'labelAlign'
                          ? 'Label alignment'
                          : label(key);
                if (typeof control === 'object' && 'range' in control) {
                  return (
                    <NumericProperty
                      {...control.range}
                      disabled={inactive}
                      key={key}
                      label={text}
                      onChange={(v) => set(key, v)}
                      value={Number(value)}
                    />
                  );
                }
                if (typeof control === 'boolean') {
                  return (
                    <Switch
                      checked={Boolean(value)}
                      disabled={inactive}
                      key={key}
                      label={text}
                      onChange={(v) => set(key, v)}
                    />
                  );
                }
                if (typeof control === 'object') {
                  return (
                    <div className="choice-property" key={key}>
                      <span className="nkzw-label">{text}</span>
                      <AdaptiveSelect
                        disabled={inactive}
                        label={text}
                        onChange={(next) =>
                          set(key, control.options.find((item) => String(item) === next) ?? next)
                        }
                        options={control.options.map((item) => ({
                          label:
                            typeof item === 'number'
                              ? String(item)
                              : label(item.replaceAll('-', ' ')),
                          value: String(item),
                        }))}
                        value={String(value)}
                      />
                    </div>
                  );
                }
                return (
                  <Field key={key} label={text} layout="inline">
                    {(props) => (
                      <TextField
                        {...props}
                        onChange={(e) => set(key, e.currentTarget.value)}
                        value={String(value)}
                      />
                    )}
                  </Field>
                );
              })}
            </Box>
          </div>
        </section>
        <Code accent={accent} density={density} name={name} shape={shape} values={values} />
        <Reference
          name={name === 'MarkdownEditor' && values.view === 'Markdown' ? 'MarkdownSource' : name}
        />
      </>
    );
  }
  return { initial, name, Playground, ...componentInfo(name) };
}
