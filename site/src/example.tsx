import type { Accent, Shape } from '@nkzw/design';
import { Box, Button, Field, Select, Switch, Textarea, TextField } from '@nkzw/design';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { useState, type ReactNode } from 'react';
import { componentInfo, label } from './componentInfo.js';
import { Code, Reference } from './Usage.js';

type Value = string | boolean | number;
type Option = { options: ReadonlyArray<string | number> };
type Controls = Record<string, Value | Option>;
type Values<C extends Controls> = {
  [K in keyof C]: C[K] extends Option
    ? C[K]['options'][number]
    : C[K] extends boolean
      ? boolean
      : C[K] extends number
        ? number
        : string;
};
export function pick<const T extends ReadonlyArray<string | number>>(...options: T) {
  return { options };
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
  | 'Scrubber'
  | 'AnimatedNumber'
  | 'ComparisonLens'
  | 'ImageAccent'
  | 'GenerativeMark'
  | 'CodeBlock'
  | 'Markdown'
  | Extract<keyof typeof import('@nkzw/design/charts'), Capitalize<string>>
  | 'MarkdownEditor'
  | 'EmojiPicker'
  | Exclude<
      Extract<keyof typeof import('@nkzw/design'), Capitalize<string>>,
      'TypeaheadDataSource' | 'TypeaheadDataSourceEntry'
    >;

type Example = ComponentName | 'Stack' | 'VStack';

// Keep the trigger anchored when a preview can grow during interaction.
const placement = {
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
  SplitButton: 'top',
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

export function example<Name extends Example, C extends Controls>(
  name: Name,
  controls: C,
  render: (
    values: Values<C>,
    set: <K extends keyof C>(key: K, value: Values<C>[K]) => void,
    live: boolean,
  ) => ReactNode,
  variants: ReadonlyArray<readonly [string, Partial<Values<NoInfer<C>>>]>,
) {
  const initial = Object.fromEntries(
    Object.entries(controls).map(([key, value]) => [
      key,
      typeof value === 'object' ? value.options[0] : value,
    ]),
  ) as Values<C>;
  const presets = variants.map(([title, overrides]) => ({
    title,
    values: { ...initial, ...overrides },
  }));

  function Variant({ title, values }: { title: string; values: Values<C> }) {
    const [sample, setSample] = useState(values);
    return (
      <div aria-label={title} className="variant nkzw-stack" role="group">
        <div className="preview" data-demo={name}>
          {render(
            sample,
            (key, value) => setSample((current) => ({ ...current, [key]: value })),
            false,
          )}
        </div>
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
    const [version, setVersion] = useState(0);
    const theme = { 'data-density': density, 'data-nkzw': appearance };
    function reset() {
      setValues(initial);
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
          {presets.map((preset) => (
            <Variant {...preset} key={preset.title} />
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
              role="group"
              {...theme}
            >
              <div className="demo preview" data-demo={name} key={version}>
                {render(values, set, true)}
              </div>
            </div>
            <Box className="properties nkzw-stack">
              {Object.entries(controls).map(([key, control]) => {
                if (name === 'CardStack' && key === 'rowPreview' && values.arrangement !== 'row') {
                  return null;
                }
                if (name === 'MarkdownEditor' && key === 'view') {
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
                  (name === 'Note' && key === 'inlineTitle' && !values.title) ||
                  (name === 'MarkdownEditor' &&
                    (values.view === 'Markdown'
                      ? key === 'toolbar' || key === 'catalog'
                      : key === 'headingMarkers'));
                const value = values[key];
                const text =
                  key === 'shortcut' && name === 'CommandPalette'
                    ? 'Keyboard trigger'
                    : key === 'shortcuts'
                      ? 'Show shortcuts'
                      : key === 'labelAlign'
                        ? 'Label alignment'
                        : label(key);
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
                return (
                  <Field key={key} label={text} layout="inline">
                    {(props) =>
                      typeof control === 'object' ? (
                        <Select
                          {...props}
                          disabled={inactive}
                          onChange={(v) =>
                            set(key, control.options.find((option) => String(option) === v) ?? v)
                          }
                          value={String(value)}
                        >
                          {control.options.map((item) => (
                            <option key={item} value={item}>
                              {typeof item === 'number' ? item : label(item.replaceAll('-', ' '))}
                            </option>
                          ))}
                        </Select>
                      ) : (
                        <TextField
                          {...props}
                          onChange={(e) => set(key, e.currentTarget.value)}
                          value={String(value)}
                        />
                      )
                    }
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
