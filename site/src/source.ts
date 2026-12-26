import type { Accent, Shape } from '@nkzw/design';
import type { ComponentName } from './example.js';
import { prints } from './prints.js';

export type ExampleName = ComponentName | 'Stack' | 'VStack';
const demos = import.meta.glob<string>('./demos/*.tsx', {
  eager: true,
  import: 'default',
  query: '?raw',
});
type DemoName = keyof typeof import('./additions.js').additions;
function hasDemo(name: ExampleName): name is DemoName {
  return './demos/' + name + '.tsx' in demos;
}
const chartNames = new Set<ExampleName>([
  'LineChart',
  'RankedBars',
  'Histogram',
  'ChangeChart',
  'StackedArea',
  'ScatterPlot',
]);
const optional: Partial<Record<ExampleName, string>> = {
  AnimatedNumber: '@nkzw/design/animated-number',
  CardStack: '@nkzw/design/card-stack',
  CodeEditor: '@nkzw/design-editor/code',
  ComparisonLens: '@nkzw/design/comparison-lens',
  DirectManipulation: '@nkzw/design/direct-manipulation',
  ElasticBudget: '@nkzw/design/elastic-budget',
  ExpandableSurface: '@nkzw/design/expandable-surface',
  ExplodedView: '@nkzw/design/exploded-view',
  Footer: '@nkzw/design/site',
  GenerativeMark: '@nkzw/design/generative-mark',
  Header: '@nkzw/design/site',
  ImageAccent: '@nkzw/design/image-accent',
  ImageAtmosphere: '@nkzw/design/image-atmosphere',
  InteractiveEquation: '@nkzw/design/interactive-equation',
  LinkedExploration: '@nkzw/design/linked-exploration',
  Markdown: '@nkzw/design/markdown',
  Path: '@nkzw/design/path',
  Scrubber: '@nkzw/design/scrubber',
  SelectiveUndo: '@nkzw/design/selective-undo',
  SharedFraming: '@nkzw/design/shared-framing',
};
export const componentModule = (name: ExampleName) =>
  optional[name] ??
  (name === 'CodeBlock'
    ? '@nkzw/design/code-block'
    : chartNames.has(name)
      ? '@nkzw/design/charts'
      : name === 'EmojiPicker'
        ? '@nkzw/design/emoji'
        : name === 'MarkdownEditor'
          ? '@nkzw/design-editor'
          : name === 'Stack' || name === 'VStack'
            ? '@nkzw/stack'
            : '@nkzw/design');
type Value = string | boolean | number;
const quote = (value: Value) => JSON.stringify(value);
const indent = (text: string, spaces: number) =>
  text
    .split('\n')
    .map((line) => ' '.repeat(spaces) + line)
    .join('\n');
const literal = (value: Value) =>
  typeof value === 'string' && !/["&<>\n\r\t]/.test(value)
    ? quote(value)
    : '{' + quote(value) + '}';
const text = (value: Value) =>
  typeof value === 'string' && /^[\w][\w .,?!…-]*$/u.test(value) && value.trim() === value
    ? value
    : '{' + quote(value) + '}';

// Build ordinary TSX. Preview strings are always data, never executable expressions.
export function source(
  name: ExampleName,
  values: Record<string, Value>,
  accent: Accent = 'blue',
  shape: Shape = 'default',
  density = 'default',
) {
  const attributes =
    (accent === 'blue' ? '' : ' data-nkzw-accent="' + accent + '"') +
    (shape === 'default' ? '' : ' data-nkzw-shape="' + shape + '"') +
    (density === 'default' ? '' : ' data-density="' + density + '"');
  if (hasDemo(name)) {
    const code = demos['./demos/' + name + '.tsx']
      .replace(
        "import { layers } from '../printLayers.js';",
        [
          '',
          'const layers = [',
          ...['Sky', 'Sun', 'Mountain', 'Shore'].map(
            (label) =>
              "  { src: '/prints/blue-hour-" +
              label.toLowerCase() +
              ".webp', label: '" +
              label +
              "' },",
          ),
          '];',
        ].join('\n'),
      )
      .replace("import { prints } from '../prints.js';", () =>
        [
          '',
          'const prints = [',
          ...prints.map(
            ({ title }) =>
              "  { src: '/prints/" +
              title.toLowerCase().replaceAll(' ', '-') +
              ".webp', title: '" +
              title +
              "' },",
          ),
          '];',
        ].join('\n'),
      )
      .replace('../../examples/avatar.jpg', './portrait.jpg');
    const props = Object.entries(values)
      .map(([key, value]) => key + '=' + literal(value))
      .join('\n        ');
    return (
      code.trimEnd() +
      '\n\nexport function Example() {\n  return (\n    <div data-nkzw="auto"' +
      attributes +
      '>\n      <Demo\n        ' +
      props +
      '\n      />\n    </div>\n  );\n}'
    );
  }
  const imports: Array<string> = [];
  const components: Array<string> = name === 'Stack' || name === 'VStack' ? [] : [name];
  let setup = '';
  let outside = '';
  const { asyncAction, children, icon, shimmer } = values;
  const attrs = (...keys: Array<string>) =>
    keys.flatMap((key) => {
      const v = values[key];
      if (
        v === undefined ||
        v === false ||
        (v === '' && !['label', 'text'].includes(key)) ||
        (v === 'default' && ['tone', 'variant', 'size'].includes(key)) ||
        (key === 'columns' && v === 'auto')
      ) {
        return [];
      }
      return [v === true ? key : key + '=' + literal(v)];
    });
  const element = (props: Array<string>, body?: string, tag: string = name) => {
    const inline =
      '<' +
      [tag, ...props].join(' ') +
      (body === undefined ? ' />' : '>' + body + '</' + tag + '>');
    if (!inline.includes('\n') && inline.length < 72) {
      return inline;
    }
    const start = props.length ? '<' + tag + '\n' + indent(props.join('\n'), 2) + '\n' : '<' + tag;
    return body === undefined ? start + '/>' : start + '>\n' + indent(body, 2) + '\n</' + tag + '>';
  };
  const state = (key: string, initial: string) => {
    setup +=
      'const [' +
      key +
      ', set' +
      key[0].toUpperCase() +
      key.slice(1) +
      '] = useState(' +
      initial +
      ');\n';
  };
  const addIcon = (iconName: string) =>
    imports.push('import { ' + iconName + "Icon } from '@phosphor-icons/react/" + iconName + "';");
  const wait = 'await new Promise(resolve => setTimeout(resolve, 950));';
  const build = () => {
    switch (name) {
      case 'Markdown':
        outside = 'const source = ' + quote(children) + ';\n\n';
        return element(
          [...attrs('headingOffset'), ...(values.ligatures ? [] : ['ligatures={false}'])],
          '{source}',
        );
      case 'Note':
        return element(
          [...attrs('tone', 'variant', 'title'), ...(values.title ? attrs('inlineTitle') : [])],
          text(children),
        );
      case 'Notification': {
        const props = attrs('tone');
        if (!values.dismissible && !values.actionLabel) {
          return element(props, text(children));
        }
        state('visible', 'true');
        if (values.dismissible) {
          props.push('onDismiss={() => setVisible(false)}');
        }
        if (values.actionLabel) {
          props.push(
            ...attrs('actionLabel'),
            'action={async () => {\n  ' + wait + '\n  setVisible(false);\n}}',
          );
        }
        components.push('Button');
        return (
          '<>\n  <Button onClick={() => setVisible(true)}>Show notification</Button>\n  {visible && (\n' +
          indent(element(props, text(children)), 4) +
          '\n  )}\n</>'
        );
      }
      case 'Button': {
        const props = attrs('appearance', 'disabled', 'motion', 'size', 'tone', 'variant');
        if (asyncAction) {
          setup = 'async function save() {\n  ' + wait + '\n}\n';
          props.unshift('action={save}');
        }
        if (icon !== 'none') {
          addIcon('FloppyDisk');
          props.push('icon={<FloppyDiskIcon />}');
          if (icon === 'end') {
            props.push('iconPosition="end"');
          }
          if (icon === 'icon-only') {
            props.push('iconOnly');
          }
        }
        if (shimmer !== 'none') {
          props.push(...attrs('shimmer'));
        }
        return element(props, text(children));
      }
      case 'CopyButton':
        return element(
          ['text="vp add @nkzw/design"', ...attrs('variant', 'size', 'iconOnly')],
          text(children),
        );
      case 'StableLabel':
        components.push('Button');
        state('alternate', 'false');
        return element(
          ['onClick={() => setAlternate(!alternate)}'],
          element(
            ['reserve={[' + quote(children) + ', ' + quote(values.reserve) + ']}'],
            '{alternate ? ' + quote(values.reserve) + ' : ' + quote(children) + '}',
          ),
          'Button',
        );
      case 'Checkbox':
      case 'Switch':
        state('checked', quote(values.checked));
        return element([
          'checked={checked}',
          ...attrs('label', 'disabled'),
          ...(values.shape === 'inherit' ? [] : attrs('shape')),
          asyncAction
            ? 'action={async next => {\n  ' + wait + '\n  setChecked(next);\n}}'
            : 'onChange={setChecked}',
        ]);
      case 'Select':
      case 'SegmentedControl': {
        state('range', quote(values.value));
        const props = ['value={range}', 'onChange={setRange}', ...attrs('variant', 'disabled')];
        const options = "['Day', 'Week', 'Month']";
        return name === 'Select'
          ? element(
              ['aria-label="Range"', ...props],
              '{' + options + '.map(day => (\n  <option key={day}>{day}</option>\n))}',
            )
          : element([
              'label="Range"',
              ...props,
              ...attrs('wide'),
              'options={' + options + '.map(value => ({ label: value, value }))}',
            ]);
      }
      case 'CodeEditor': {
        state('code', quote('export const speed = 1.5;'));
        return element([
          'value={code}',
          'onChange={setCode}',
          ...attrs('filename', 'lineNumbers', 'readOnly', 'wrap'),
        ]);
      }
      case 'MarkdownEditor':
      case 'EmojiPicker': {
        const custom = values.custom || values.catalog === 'Custom';
        if (custom) {
          outside = "const emoji = { approved: '✅', launch: '🚀', thanks: '🙌', idea: '💡' };\n\n";
        }
        const options = custom
          ? ['emoji={emoji}']
          : values.catalog === 'Off'
            ? ['emoji={false}']
            : [];
        if (name === 'MarkdownEditor') {
          imports.push(
            "import { SegmentedControl } from '@nkzw/design';",
            "import { MarkdownSource } from '@nkzw/design-editor/source';",
          );
          state('view', quote(values.view));
          state('markdown', quote('## Release notes\n\nReview **mobile** and *desktop*.'));
          const shared = [
            'value={markdown}',
            'onChange={setMarkdown}',
            ...attrs('placeholder', 'variant', 'readOnly'),
            ...(values.ligatures ? [] : ['ligatures={false}']),
          ];
          const control = element(
            [
              'label="Editor view"',
              'value={view}',
              'onChange={setView}',
              "options={['Document', 'Markdown'].map(label => ({ label, value: label }))}",
            ],
            undefined,
            'SegmentedControl',
          );
          const document = element([
            'aria-label="Release notes"',
            ...shared,
            ...options,
            ...(values.toolbar ? [] : ['toolbar={false}']),
          ]);
          const source = element(
            ['aria-label="Markdown source"', ...shared, ...attrs('headingMarkers')],
            undefined,
            'MarkdownSource',
          );
          return [
            control,
            "{view === 'Markdown' ? (",
            indent(source, 2),
            ') : (',
            indent(document, 2),
            ')}',
          ].join('\n');
        }
        state('reaction', "''");
        return (
          element([
            'label="Add reaction"',
            'action={setReaction}',
            ...options,
            ...attrs('disabled'),
            ...(values.iconOnly ? [] : ['iconOnly={false}']),
          ]) + '\n<output aria-label="Reaction">{reaction}</output>'
        );
      }
      case 'NumberInput':
        return element([
          'aria-label="Quantity"',
          ...attrs('placeholder', 'size', 'decimal', 'signed', 'variant', 'disabled', 'readOnly'),
        ]);
      case 'TextField':
      case 'Textarea':
        return element([
          name === 'TextField' ? 'aria-label="Project name"' : 'aria-label="Comment"',
          ...(values.autoGrow === false ? ['autoGrow={false}'] : []),
          ...attrs('placeholder', 'type', 'rows', 'variant', 'disabled', 'readOnly'),
        ]);
      case 'Field':
        components.push('TextField');
        return element(
          attrs('label', 'description', 'error', 'layout', 'labelAlign'),
          '{input => <TextField {...input} defaultValue="Hana Ito" />}',
        );
      case 'Fieldset':
        components.push('Field', 'TextField');
        return element(
          attrs('legend', 'disabled', 'labelAlign'),
          ['Name', 'Email']
            .map((label) =>
              element(
                ['label="' + label + '"', ...attrs('layout')],
                '{input => <TextField {...input} ' +
                  (label === 'Name'
                    ? 'defaultValue="Hana Ito"'
                    : 'type="email" placeholder="name@example.com"') +
                  ' />}',
                'Field',
              ),
            )
            .join('\n'),
        );
      case 'TagInput':
      case 'Typeahead': {
        const tags = name === 'TagInput';
        components.push('TypeaheadDataSource', 'TypeaheadDataSourceEntry');
        outside =
          'const dataSource = new TypeaheadDataSource<string>(null, 5);\nconst entries = ' +
          (tags
            ? "['Design', 'Mobile', 'Web', 'Icons', 'Testing', 'Documentation']"
            : "['Hana Ito', 'Jun Park', 'Alex Rivera', 'Maya Chen']") +
          '.map(\n  name => new TypeaheadDataSourceEntry(name, name, name),\n);\ndataSource.addEntries(entries);\n\n';
        if (tags) {
          setup =
            "const [tags, setTags] = useState<ReadonlyArray<string>>(['Design', 'Mobile']);\n";
        }
        return element([
          ...(tags
            ? ['label="Topics"', 'value={tags}', 'onChange={setTags}']
            : [
                "inputProps={{ 'aria-label': 'Find a person' }}",
                ...(icon === false ? ['icon={false}'] : []),
              ]),
          'dataSource={dataSource}',
          'emptySuggestions={entries}',
          tags ? 'emptyResult="No matching tags"' : 'emptyResult="No matching people"',
          ...attrs('placeholder', 'variant', 'clearable', 'disabled', 'readOnly'),
        ]);
      }
      case 'Box':
        return element([], text(children));
      case 'Page':
        components.push('Box');
        return element(attrs('width'), '<Box>Page content</Box>');
      case 'Grid':
      case 'CardGrid': {
        const tile = name === 'Grid' ? 'Box' : 'Card';
        components.push(tile);
        return element(
          attrs('columns', 'gap'),
          ['Design', 'Engineering', 'Research', 'Writing']
            .map((item) => element([], item, tile))
            .join('\n'),
        );
      }
      case 'Stack':
      case 'VStack': {
        const row = name === 'Stack';
        imports.push(
          row ? "import Stack from '@nkzw/stack';" : "import { VStack } from '@nkzw/stack';",
        );
        components.push(...(row ? ['Avatar', 'Badge'] : ['Box']));
        return element(
          attrs('alignCenter', 'between', 'gap', 'wrap', 'padding', 'reverse'),
          row
            ? '<Avatar name="Hana Ito" />\n<strong>Hana Ito</strong>\n<Badge>Owner</Badge>'
            : '<Box>Profile</Box>\n<Box>Notifications</Box>\n<Box>Connected apps</Box>',
        );
      }
      case 'Badge':
        return element(attrs('tone', 'variant'), text(children));
      case 'Avatar':
        return element(['name=' + literal(values.name), ...attrs('size', 'variant')]);
      case 'Card':
        return element(attrs('motion', 'surface'), text(children));
      case 'ProjectCard':
        if (icon) {
          addIcon('Swatches');
        }
        return element(
          [
            'href="#card"',
            'title=' + literal(values.title),
            ...attrs('motion', 'surface'),
            ...(icon ? ['icon={<SwatchesIcon size={24} color="var(--nkzw-accent)" />}'] : []),
          ],
          text(children),
        );
      case 'Holo':
        return element(attrs('variant', 'mode'), text(children));
      case 'Shimmer': {
        if (values.example === 'custom') {
          components.push('Disclosure');
        }
        const sample = {
          card: '<article>Reading list</article>',
          custom:
            '<Disclosure title="Keyboard shortcuts">Press <kbd>⌘ K</kbd> or <kbd>Ctrl K</kbd> to open commands.</Disclosure>',
          form: '<input aria-label="Name" />',
          profile: '<strong>Hana Ito</strong>',
        };
        return element(
          ['loading={' + values.loading + '}', ...attrs('variant')],
          sample[values.example as keyof typeof sample],
        );
      }
      case 'Tooltip':
        components.push('Button');
        return element(
          [
            'content=' + literal(values.content),
            ...attrs('description', 'delay', 'side', 'shortcut'),
          ],
          '<Button>Duplicate</Button>',
        );
      case 'Dialog':
      case 'CommandPalette':
      case 'DropdownMenu': {
        const menu = name === 'DropdownMenu';
        const confirm = name === 'Dialog';
        if (!menu) {
          components.push('Button');
          state('open', 'false');
        }
        const props = menu
          ? attrs('label', 'align', 'disabled')
          : ['open={open}', 'onOpenChange={setOpen}'];
        if (confirm) {
          state('count', '0');
          props.push(
            'title=' + literal(values.title),
            'confirmLabel=' + literal(values.confirmLabel),
            ...attrs('description', 'size', 'tone'),
            'action={async () => {\n' +
              (asyncAction ? '  ' + wait + '\n' : '') +
              '  setCount(n => n + 1);\n}}',
          );
        } else {
          state('selected', "''");
          if (menu && values.icons) {
            addIcon('Folder');
            addIcon('Plus');
          }
          props.push(
            ...attrs('placeholder', 'empty', 'shortcut'),
            'action={setSelected}',
            (menu ? 'items' : 'commands') +
              "={[\n  { label: 'Open project', value: 'open'" +
              (menu && values.icons ? ', icon: <FolderIcon />' : '') +
              (values.shortcuts ? ", shortcut: '⌘ O'" : '') +
              " },\n  { label: 'New project', value: 'new'" +
              (menu && values.icons ? ', icon: <PlusIcon />' : '') +
              (values.descriptions ? ", description: 'Start from scratch'" : '') +
              ' },\n]}',
          );
        }
        const trigger = menu
          ? ''
          : '<Button onClick={() => setOpen(true)}>Open ' +
            (confirm ? 'dialog' : 'commands') +
            '</Button>\n';
        return (
          '<>\n' +
          indent(
            trigger +
              element(props) +
              '\n<output>{' +
              (confirm ? 'count' : 'selected') +
              '}</output>',
            2,
          ) +
          '\n</>'
        );
      }
      case 'Settings': {
        state('section', quote(values.section));
        state('enabled', 'true');
        if (values.icons) {
          addIcon('Gear');
          addIcon('Bell');
        }
        if (values.inDialog) {
          components.push('Dialog');
          state('open', 'false');
        }
        if (values.inDialog || values.showReset) {
          components.push('Button');
        }
        components.push('Switch');
        const sections = ['General', 'Notifications'].map(
          (label, i) =>
            "  { label: '" +
            label +
            "', value: '" +
            label.toLowerCase() +
            "'" +
            (values.icons ? ', icon: <' + (i ? 'Bell' : 'Gear') + 'Icon />' : '') +
            ' },',
        );
        const content = element(
          [
            'label="Settings"',
            'value={section}',
            'onChange={setSection}',
            'sections={[\n' + sections.join('\n') + '\n]}',
            ...(values.showReset
              ? ['actions={<Button onClick={() => setEnabled(true)}>Reset</Button>}']
              : []),
          ],
          '{section === \'general\' ? (\n  <Switch label="Sync across devices" checked={enabled} onChange={setEnabled} />\n) : (\n  <p>Notification preferences</p>\n)}',
        );
        return values.inDialog
          ? '<>\n  <Button onClick={() => setOpen(true)}>Open settings</Button>\n' +
              indent(
                element(
                  ['open={open}', 'onOpenChange={setOpen}', 'size="wide"', 'title="Settings"'],
                  content,
                  'Dialog',
                ),
                2,
              ) +
              '\n</>'
          : content;
      }
    }
  };
  const jsx = build();
  if (setup.includes('useState(') || setup.includes('useState<')) {
    imports.unshift("import { useState } from 'react';");
  }
  imports.push('import { ' + components.join(', ') + " } from '" + componentModule(name) + "';");
  return (
    imports.join('\n') +
    '\n\n' +
    outside +
    'export function Example() {\n' +
    (setup ? indent(setup.trimEnd(), 2) + '\n\n' : '') +
    '  return (\n    <div data-nkzw="auto"' +
    attributes +
    '>\n' +
    indent(jsx, 6) +
    '\n    </div>\n  );\n}'
  );
}
