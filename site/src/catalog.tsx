import type { FeedbackTone } from '@nkzw/design';
import {
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  CardGrid,
  Checkbox,
  CommandPalette,
  CopyButton,
  Dialog,
  Disclosure,
  DropdownMenu,
  Field,
  Fieldset,
  Grid,
  Holo,
  Note,
  Notification,
  NumberInput,
  holoVariants,
  shapes,
  shimmerVariants,
  Page,
  ProjectCard,
  SegmentedControl,
  Select,
  Settings,
  Shimmer,
  StableLabel,
  Switch,
  Textarea,
  TextField,
  Tooltip,
  Typeahead,
  gaps,
  spacing,
  type GridProps,
  type DialogProps,
  type CommandPaletteProps,
} from '@nkzw/design';
import { MarkdownEditor, type MarkdownEditorProps } from '@nkzw/design-editor';
import type { MarkdownSourceProps } from '@nkzw/design-editor/source';
import { EmojiPicker } from '@nkzw/design/emoji';
import { Markdown } from '@nkzw/design/markdown';
import Stack, { VStack } from '@nkzw/stack';
import { ArrowsOutSimpleIcon } from '@phosphor-icons/react/ArrowsOutSimple';
import { BellIcon } from '@phosphor-icons/react/Bell';
import { CardsIcon } from '@phosphor-icons/react/Cards';
import { ChartLineIcon } from '@phosphor-icons/react/ChartLine';
import { ChatCircleIcon } from '@phosphor-icons/react/ChatCircle';
import { CompassIcon } from '@phosphor-icons/react/Compass';
import { CopyIcon } from '@phosphor-icons/react/Copy';
import { CursorClickIcon } from '@phosphor-icons/react/CursorClick';
import { FloppyDiskIcon } from '@phosphor-icons/react/FloppyDisk';
import { FolderIcon } from '@phosphor-icons/react/Folder';
import { GearIcon } from '@phosphor-icons/react/Gear';
import { ImagesIcon } from '@phosphor-icons/react/Images';
import { LayoutIcon } from '@phosphor-icons/react/Layout';
import { ListChecksIcon } from '@phosphor-icons/react/ListChecks';
import { MagicWandIcon } from '@phosphor-icons/react/MagicWand';
import { MagnifyingGlassIcon } from '@phosphor-icons/react/MagnifyingGlass';
import { NotePencilIcon } from '@phosphor-icons/react/NotePencil';
import { PlusIcon } from '@phosphor-icons/react/Plus';
import { SlidersHorizontalIcon } from '@phosphor-icons/react/SlidersHorizontal';
import { SquaresFourIcon } from '@phosphor-icons/react/SquaresFour';
import { SwatchesIcon } from '@phosphor-icons/react/Swatches';
import { TableIcon } from '@phosphor-icons/react/Table';
import { TextTIcon } from '@phosphor-icons/react/TextT';
import { lazy, Suspense, useState, type ReactNode } from 'react';
import { profile } from '../examples/avatar.js';
import { Loading } from '../examples/Loading.js';
import { additions } from './additions.js';
import { data, Tags } from './demos/Tags.js';
import { example, pick, scrub, type ComponentName } from './example.js';
import { ChoiceStrip, MenuChoice } from './Gallery.js';
import { MarkdownSource } from './MarkdownSource.js';

const CodeEditor = lazy(async () => ({
  default: (await import('@nkzw/design-editor/code')).CodeEditor,
}));
function CodeDemo(props: {
  filename: string;
  lineNumbers: boolean;
  readOnly: boolean;
  wrap: boolean;
}) {
  const [value, set] = useState(
    props.filename === 'notes.txt'
      ? 'Play the recording at 1.5× speed.'
      : 'export const speed = 1.5;',
  );
  return (
    <Suspense fallback={null}>
      <CodeEditor {...props} onChange={set} value={value} />
    </Suspense>
  );
}
const reactions = { approved: '✅', idea: '💡', launch: '🚀', thanks: '🙌' };
function EmojiDemo({
  custom,
  disabled,
  iconOnly,
}: {
  custom: boolean;
  disabled: boolean;
  iconOnly: boolean;
}) {
  const [reaction, set] = useState('');
  return (
    <div className="nkzw-row reaction-example">
      <EmojiPicker
        action={set}
        disabled={disabled}
        emoji={custom ? reactions : undefined}
        iconOnly={iconOnly}
        label={custom ? 'React to review' : 'Add reaction'}
      />
      <output aria-label="Reaction">{reaction}</output>
    </div>
  );
}

function EditorDemo({
  catalog,
  headingMarkers,
  onViewChange,
  toolbar,
  view,
  ...props
}: MarkdownEditorProps & {
  catalog: string;
  headingMarkers: MarkdownSourceProps['headingMarkers'];
  onViewChange?: (view: 'Document' | 'Markdown') => void;
  view: 'Document' | 'Markdown';
}) {
  const [expanded, setExpanded] = useState(false);
  const [value, set] = useState(
    onViewChange
      ? '## Release notes\n\nReview **mobile** and *desktop* with `preview`.\n\n```js\nconst ready = tasks.every(t => t.done);\n```\n\n- [x] Review the icons\n- [ ] Test on mobile'
      : '## Release notes\n\nReview **mobile** and *desktop* with `preview`.\n\n- [x] Update the icons',
  );
  const sourceProps = {
    ...props,
    ariaLabel: 'Markdown source',
    headingMarkers,
    onChange: set,
    value,
  };
  return (
    <>
      {onViewChange && (
        <div className="nkzw-row nkzw-between">
          <SegmentedControl
            label="Editor view"
            onChange={onViewChange}
            options={[
              { label: 'Document', value: 'Document' },
              { label: 'Markdown', value: 'Markdown' },
            ]}
            value={view}
          />
          {view === 'Markdown' && (
            <Button
              icon={<ArrowsOutSimpleIcon />}
              iconOnly
              onClick={() => setExpanded(true)}
              title="Expand editor"
              variant="quiet"
            >
              Expand editor
            </Button>
          )}
        </div>
      )}
      {view === 'Markdown' ? (
        <Suspense fallback={<div aria-busy="true" className="source-loading" />}>
          <MarkdownSource {...sourceProps} />
          {onViewChange && (
            <Dialog onOpenChange={setExpanded} open={expanded} size="wide" title="Markdown source">
              <MarkdownSource {...sourceProps} variant="plain" />
            </Dialog>
          )}
        </Suspense>
      ) : (
        <MarkdownEditor
          {...props}
          aria-label="Release notes"
          emoji={catalog === 'Off' ? false : catalog === 'Custom' ? reactions : undefined}
          onChange={set}
          toolbar={toolbar}
          value={value}
        />
      )}
    </>
  );
}

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 950));
const motion = pick('none', 'subtle', 'playful', 'lift');
const surface = pick('solid', 'glass');
const tone = pick('default', 'success', 'danger');
const variant = pick('outline', 'filled', 'inset', 'quiet');
const layout = pick('stacked', 'inline');
const labelAlign = pick('border', 'text');
const disabled = false;
const options = ['Day', 'Week', 'Month'].map((label) => ({ label, value: label }));
const commands = [
  { label: 'Open project', shortcut: '⌘ O', value: 'Open project' },
  { label: 'New project', shortcut: '⌘ N', value: 'New project' },
  { label: 'Duplicate project', value: 'Duplicate project' },
  { description: 'As an image', label: 'Export', value: 'Export' },
  { label: 'Preferences', shortcut: '⌘ ,', value: 'Preferences' },
];
const people = data(['Hana Ito', 'Jun Park', 'Alex Rivera', 'Maya Chen']);

function DialogDemo(
  props: Pick<DialogProps, 'title' | 'size' | 'description'> & {
    asyncAction: boolean;
    confirmLabel: string;
    tone: 'default' | 'success' | 'danger';
    trigger?: string;
  },
) {
  const [open, setOpen] = useState(false);
  const [count, confirm] = useState(0);
  const { asyncAction, tone, trigger, ...dialog } = props;
  return (
    <>
      <Button onClick={() => setOpen(true)}>{trigger ?? 'Open dialog'}</Button>
      {count > 0 && (
        <output>
          Confirmed {count} {count === 1 ? 'time' : 'times'}
        </output>
      )}
      <Dialog
        {...dialog}
        action={async () => {
          if (asyncAction) {
            await pause();
          }
          confirm((n) => n + 1);
        }}
        onOpenChange={setOpen}
        open={open}
        tone={tone === 'default' ? undefined : tone}
      />
    </>
  );
}
function NotificationDemo({
  actionLabel,
  children,
  dismissible,
  tone,
}: {
  actionLabel: string;
  children: string;
  dismissible: boolean;
  tone: FeedbackTone;
}) {
  const [visible, setVisible] = useState(true);
  const props = { onDismiss: dismissible ? () => setVisible(false) : undefined, tone };
  async function complete() {
    await pause();
    setVisible(false);
  }
  return (
    <div className="notification-preview">
      {visible ? (
        actionLabel ? (
          <Notification {...props} action={complete} actionLabel={actionLabel}>
            {children}
          </Notification>
        ) : (
          <Notification {...props}>{children}</Notification>
        )
      ) : (
        <Button onClick={() => setVisible(true)}>Show notification</Button>
      )}
    </div>
  );
}

function CommandsDemo({
  descriptions,
  shortcuts,
  trigger,
  ...props
}: Pick<CommandPaletteProps<string>, 'placeholder' | 'empty' | 'shortcut'> & {
  descriptions: boolean;
  shortcuts: boolean;
  trigger?: string;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState('');
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        {trigger ?? 'Open commands'}
        {props.shortcut && <kbd>⌘ K</kbd>}
      </Button>
      {selected && <output>{selected}</output>}
      <CommandPalette
        {...props}
        action={setSelected}
        commands={commands.map((item) => ({
          ...item,
          description: descriptions ? item.description : undefined,
          shortcut: shortcuts ? item.shortcut : undefined,
        }))}
        onOpenChange={setOpen}
        open={open}
      />
    </>
  );
}
function Preferences({
  icons,
  inDialog,
  onChange,
  section,
  showReset,
}: {
  icons: boolean;
  inDialog: boolean;
  onChange: (value: string) => void;
  section: string;
  showReset: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('Studio');
  const [format, setFormat] = useState('PNG');
  const [sync, setSync] = useState(true);
  const [email, setEmail] = useState(false);
  const [mentions, setMentions] = useState(true);
  const [weekly, setWeekly] = useState(false);
  const screen = (
    <Settings
      actions={
        showReset ? (
          <Button
            onClick={() => {
              if (section === 'general') {
                setName('Studio');
                setSync(true);
                setFormat('PNG');
              } else {
                setEmail(false);
                setMentions(true);
                setWeekly(false);
              }
            }}
            variant="quiet"
          >
            Restore defaults
          </Button>
        ) : null
      }
      label="Settings"
      onChange={onChange}
      sections={[
        { icon: icons && <GearIcon size={16} />, label: 'General', value: 'general' },
        { icon: icons && <BellIcon size={16} />, label: 'Notifications', value: 'notifications' },
      ]}
      value={section}
    >
      {section === 'general' ? (
        <>
          <Field label="Workspace" layout="inline">
            {(input) => (
              <TextField {...input} onChange={(e) => setName(e.currentTarget.value)} value={name} />
            )}
          </Field>
          <Field label="Export format" layout="inline">
            {(input) => (
              <Select {...input} onChange={setFormat} value={format}>
                <option>PNG</option>
                <option>SVG</option>
                <option>WebP</option>
              </Select>
            )}
          </Field>
          <Switch checked={sync} label="Sync across devices" onChange={setSync} />
        </>
      ) : (
        <>
          <Switch checked={email} label="Email updates" onChange={setEmail} />
          <Switch checked={mentions} label="Mentions" onChange={setMentions} />
          <Switch checked={weekly} label="Weekly summary" onChange={setWeekly} />
        </>
      )}
    </Settings>
  );
  return inDialog ? (
    <>
      <Button onClick={() => setOpen(true)}>Open settings</Button>
      <Dialog onOpenChange={setOpen} open={open} size="wide" title="Settings">
        {screen}
      </Dialog>
    </>
  ) : (
    screen
  );
}

function LayoutPreview({ children }: { children: ReactNode }) {
  return (
    <div className="page-frame">
      <div>{children}</div>
    </div>
  );
}

function PageDemo({ width }: { width: 'wide' | 'standard' | 'reading' }) {
  return (
    <LayoutPreview>
      <Page width={width}>
        <Box className="page-content">
          <div className="page-title" />
          <div />
          <div />
          <div />
        </Box>
      </Page>
    </LayoutPreview>
  );
}

const gapControl = (initial: (typeof gaps)[number]) => ({
  initial,
  range: { max: Math.max(...gaps), step: 4, unit: 'px' },
});
const grid = {
  columns: pick('auto', 1, 2, 3, 4),
  gap: gapControl(spacing.grid),
};
function Tiles({
  cards,
  columns,
  gap,
  items = ['Design', 'Engineering', 'Research', 'Writing'],
}: {
  cards?: boolean;
  columns: GridProps['columns'] | 'auto';
  gap: GridProps['gap'];
  items?: Array<string>;
}) {
  const Container = cards ? CardGrid : Grid;
  const Tile = cards ? Card : Box;
  return (
    <LayoutPreview>
      <Container columns={columns === 'auto' ? undefined : columns} gap={gap}>
        {items.map((item) => (
          <Tile key={item}>{item}</Tile>
        ))}
      </Container>
    </LayoutPreview>
  );
}

function StableDemo({ children, reserve }: { children: string; reserve: string }) {
  const [alternate, setAlternate] = useState(false);
  return (
    <Button onClick={() => setAlternate(!alternate)}>
      <StableLabel reserve={[children, reserve]}>{alternate ? reserve : children}</StableLabel>
    </Button>
  );
}

function gridVariants(cards = false) {
  return [
    [
      'Two columns',
      () => (
        <Tiles
          cards={cards}
          columns={2}
          gap={12}
          items={
            cards
              ? ['Photos', 'Albums', 'Favorites', 'Archive']
              : ['Design', 'Engineering', 'Research', 'Writing']
          }
        />
      ),
    ],
    [
      'Four columns',
      () => (
        <Tiles
          cards={cards}
          columns={4}
          gap={24}
          items={cards ? ['Sky', 'Sea', 'Sun', 'Ice'] : ['XS', 'S', 'M', 'L']}
        />
      ),
    ],
  ] as const;
}

// The sidebar, All index and packaged docs follow this order. Start with the page
// structure, keep related controls together and lead with the strongest examples among peers.
const examples = [
  {
    Icon: LayoutIcon,
    items: [
      example(
        'Page',
        { width: pick('wide', 'standard', 'reading') },
        (props) => <PageDemo {...props} />,
        [
          ['Wide', {}],
          ['Standard', { width: 'standard' }],
          ['Reading', { width: 'reading' }],
        ],
      ),
      example('Box', { children: 'Reading list' }, (props) => <Box {...props} />, [
        [
          'Summary',
          () => (
            <Box as="section">
              <strong>Reading list</strong>
              <div className="nkzw-hint">5 unread articles</div>
            </Box>
          ),
        ],
        [
          'Account',
          () => (
            <Box as="article" className="nkzw-row">
              <Avatar {...profile} />
              <strong>{profile.name}</strong>
            </Box>
          ),
        ],
        [
          'Related links',
          () => (
            <Box as="aside" className="nkzw-stack">
              <a href="#card">Cards</a>
              <a href="#grid">Grid</a>
            </Box>
          ),
        ],
      ]),
      example('Grid', grid, (props) => <Tiles {...props} />, gridVariants()),
      example(
        'Stack',
        { alignCenter: true, between: false, gap: gapControl(spacing.controls), wrap: true },
        (props) => (
          <Stack {...props}>
            <Avatar {...profile} />
            <strong>{profile.name}</strong>
            <Badge>Owner</Badge>
          </Stack>
        ),
        [
          ['Compact', {}],
          [
            'Space between',
            () => (
              <Stack alignCenter between gap={16}>
                <strong>Pull requests</strong>
                <Badge tone="success">3 merged</Badge>
              </Stack>
            ),
          ],
        ],
      ),
      example(
        'VStack',
        {
          alignCenter: false,
          gap: gapControl(spacing.stack),
          padding: gapControl(0),
          reverse: false,
        },
        (props) => (
          <VStack {...props}>
            <Box>Profile</Box>
            <Box>Notifications</Box>
            <Box>Connected apps</Box>
          </VStack>
        ),
        [
          ['Stretched', {}],
          [
            'Centered',
            () => (
              <VStack alignCenter gap={8}>
                <Avatar {...profile} />
                <strong>{profile.name}</strong>
                <Badge>Owner</Badge>
              </VStack>
            ),
          ],
          [
            'Reversed',
            () => (
              <VStack gap={4} reverse>
                <Box>Draft created</Box>
                <Box>Changes requested</Box>
                <Box>Approved</Box>
              </VStack>
            ),
          ],
        ],
      ),
      additions.Header,
      additions.PageHeader,
      additions.Footer,
    ],
    title: 'Layout',
  },
  {
    Icon: CompassIcon,
    items: [
      additions.Tabs,
      additions.TabList,
      additions.Breadcrumbs,
      additions.Path,
      additions.Disclosure,
      additions.Pagination,
      example(
        'Settings',
        {
          icons: true,
          inDialog: false,
          section: pick('general', 'notifications'),
          showReset: true,
        },
        (props, set) => (
          <Preferences
            {...props}
            onChange={(value) => set('section', value as typeof props.section)}
          />
        ),
        [
          ['With icons', { showReset: false }],
          [
            'Text only',
            {
              icons: false,
              section: 'notifications',
              showReset: false,
            },
          ],
        ],
      ),
    ],
    title: 'Navigation',
  },
  {
    Icon: CardsIcon,
    items: [
      example(
        'Card',
        { children: 'Reading list', motion, surface },
        (props) => <Card {...props} />,
        [
          ['Subtle', { motion: 'subtle' }],
          ['Playful', { children: 'Bookmarks', motion: 'playful', surface: 'glass' }],
          ['Lift', { children: 'Saved articles', motion: 'lift' }],
        ],
      ),
      example('CardGrid', grid, (props) => <Tiles {...props} cards />, gridVariants(true)),
      example(
        'ProjectCard',
        {
          children: 'Compare colors across light and dark surfaces.',
          icon: true,
          motion: pick('lift', 'none', 'subtle', 'playful'),
          surface,
          title: 'Palette',
        },
        ({ icon, ...props }) => (
          <ProjectCard
            {...props}
            href="#card"
            icon={icon ? <SwatchesIcon color="var(--nkzw-accent)" size={24} /> : null}
          />
        ),
        [
          ['Solid', {}],
          [
            'Glass',
            {
              children: 'Browse colors by hue and contrast.',
              motion: 'playful',
              surface: 'glass',
              title: 'Swatches',
            },
          ],
        ],
      ),
      additions.CardStack,
      additions.ExpandableSurface,
    ],
    title: 'Cards',
  },
  {
    Icon: CursorClickIcon,
    items: [
      example(
        'Button',
        {
          appearance: pick('flat', 'raised', 'tinted'),
          asyncAction: true,
          children: 'Save changes',
          disabled,
          icon: pick('none', 'start', 'end', 'icon-only'),
          motion,
          shimmer: pick('none', ...shimmerVariants),
          size: pick('medium', 'small', 'large'),
          tone,
          variant: pick('default', 'primary', 'quiet'),
        },
        ({ asyncAction, children, icon, shimmer, tone, variant, ...props }) => (
          <Button
            {...props}
            action={asyncAction ? pause : undefined}
            {...(icon === 'none'
              ? { iconOnly: false as const }
              : { icon: <FloppyDiskIcon />, iconOnly: icon === 'icon-only' })}
            iconPosition={icon === 'end' ? 'end' : 'start'}
            shimmer={shimmer === 'none' ? undefined : shimmer}
            tone={tone === 'default' ? undefined : tone}
            variant={variant === 'default' ? undefined : variant}
          >
            {children}
          </Button>
        ),
        [
          ['Flat', { children: 'Cancel' }],
          ['Raised', { appearance: 'raised', children: 'Save', icon: 'start' }],
          ['Tinted', { appearance: 'tinted', children: 'Continue', variant: 'primary' }],
          ['Success', { children: 'Approve', tone: 'success' }],
          ['Danger', { children: 'Delete', tone: 'danger' }],
          ['Quiet', { children: 'Skip', variant: 'quiet' }],
          ['Disabled', { children: 'Submit', disabled: true }],
        ],
      ),
      additions.SplitButton,
      example(
        'CopyButton',
        {
          children: 'Copy',
          iconOnly: false,
          size: pick('medium', 'small', 'large'),
          variant: pick('primary', 'quiet'),
        },
        (props) => <CopyButton {...props} text="vp add @nkzw/design" />,
        [
          ['With label', {}],
          ['Icon only', { iconOnly: true }],
          [
            'Quiet',
            () => (
              <CopyButton text="https://design.nakazawa.tech" variant="quiet">
                Copy link
              </CopyButton>
            ),
          ],
        ],
      ),
      additions.Toolbar,
      example(
        'CommandPalette',
        {
          descriptions: true,
          empty: 'No matching commands',
          placeholder: 'Find a command…',
          shortcut: false,
          shortcuts: true,
        },
        (props, _, live) => (
          <CommandsDemo
            {...props}
            trigger={live ? undefined : props.descriptions ? 'Find an action' : 'Quick commands'}
          />
        ),
        [
          ['With shortcuts', { shortcut: false }],
          ['Labels only', { descriptions: false, shortcut: false, shortcuts: false }],
        ],
      ),
      additions.KeyboardShortcuts,
      additions.SelectiveUndo,
      example(
        'StableLabel',
        { children: 'Copy', reserve: 'Copied' },
        (props) => <StableDemo {...props} />,
        [
          ['Copy', {}],
          ['Save', { children: 'Save', reserve: 'Saved' }],
          ['Publish', { children: 'Publish', reserve: 'Published' }],
        ],
      ),
    ],
    title: 'Buttons & actions',
  },
  {
    Icon: NotePencilIcon,
    items: [
      example(
        'Field',
        {
          description: 'Shown to other members.',
          error: '',
          label: 'Display name',
          labelAlign,
          layout,
        },
        (props) => (
          <Field {...props}>{(input) => <TextField {...input} defaultValue="Hana Ito" />}</Field>
        ),
        [
          ['Description', {}],
          ['Error', { description: '', error: 'This name is taken.' }],
        ],
      ),
      example(
        'Fieldset',
        { disabled, labelAlign, layout, legend: 'Contact details' },
        ({ layout, ...props }) => (
          <Fieldset {...props}>
            <Field label="Name" layout={layout}>
              {(input) => <TextField {...input} defaultValue="Hana Ito" />}
            </Field>
            <Field label="Email" layout={layout}>
              {(input) => <TextField {...input} placeholder="name@example.com" type="email" />}
            </Field>
          </Fieldset>
        ),
        [
          ['Stacked', {}],
          [
            'Inline',
            () => (
              <Fieldset legend="Project">
                <Field label="Slug" layout="inline">
                  {(props) => <TextField {...props} defaultValue="studio" />}
                </Field>
                <Field label="Name" layout="inline">
                  {(input) => <TextField {...input} defaultValue="Studio" />}
                </Field>
              </Fieldset>
            ),
          ],
        ],
      ),
      example(
        'TextField',
        {
          disabled,
          placeholder: 'Project name',
          readOnly: false,
          type: pick('text', 'email', 'password', 'search'),
          variant,
        },
        (props) => <TextField {...props} aria-label="Project name" />,
        [
          ['Outline', {}],
          ['Filled', { placeholder: 'you@example.com', type: 'email', variant: 'filled' }],
          ['Inset', { placeholder: 'Search files…', type: 'search', variant: 'inset' }],
        ],
      ),
      example(
        'Textarea',
        {
          autoGrow: true,
          disabled,
          placeholder: 'Leave a comment…',
          readOnly: false,
          rows: scrub(4, { max: 8, min: 2 }),
          variant,
        },
        (props) => <Textarea {...props} aria-label="Comment" />,
        [
          ['Auto-grow', {}],
          [
            'Fixed height',
            { autoGrow: false, placeholder: 'Project description…', rows: 3, variant: 'filled' },
          ],
        ],
      ),
      example(
        'NumberInput',
        {
          decimal: false,
          disabled,
          placeholder: '100',
          readOnly: false,
          signed: false,
          size: scrub(3, { max: 8, min: 3 }),
          variant,
        },
        (props) => <NumberInput {...props} aria-label="Quantity" />,
        [
          ['Whole number', {}],
          ['Decimal', { decimal: true, placeholder: '12.50', size: 5 }],
          ['Signed', { placeholder: '-10', signed: true }],
        ],
      ),
      additions.DatePicker,
      additions.FileUpload,
      additions.ValidationSummary,
    ],
    title: 'Form fields',
  },
  {
    Icon: ListChecksIcon,
    items: [
      example(
        'Checkbox',
        { checked: true, disabled, label: 'Include comments' },
        (props, set) => <Checkbox {...props} onChange={(v) => set('checked', v)} />,
        [
          ['Checked', {}],
          ['Unchecked', { checked: false, label: 'Include replies' }],
          ['Disabled', { disabled: true, label: 'Include drafts' }],
        ],
      ),
      example(
        'Switch',
        {
          asyncAction: false,
          checked: true,
          disabled,
          label: 'Wrap long lines',
          shape: pick('inherit', ...shapes),
        },
        ({ asyncAction, shape, ...rest }, set) => {
          const props = { ...rest, shape: shape === 'inherit' ? undefined : shape };
          return asyncAction ? (
            <Switch
              {...props}
              action={async (checked) => {
                await pause();
                set('checked', checked);
              }}
            />
          ) : (
            <Switch {...props} onChange={(v) => set('checked', v)} />
          );
        },
        [
          ['On', {}],
          ['Off', { checked: false, label: 'Show line numbers' }],
          ['Disabled', { disabled: true, label: 'Auto save' }],
          ['Rounded', { label: 'Show guides', shape: 'rounded' }],
          ['Rectangular', { label: 'Show grid', shape: 'rectangular' }],
        ],
      ),
      additions.RadioGroup,
      example(
        'SegmentedControl',
        {
          disabled,
          value: pick('Week', 'Day', 'Month'),
          variant: pick('inset', 'bordered', 'accent'),
          wide: false,
        },
        (props, set) => (
          <SegmentedControl
            {...props}
            label="Range"
            onChange={(value) => set('value', value as typeof props.value)}
            options={options}
          />
        ),
        [
          ['Inset', () => <ChoiceStrip items={['Metric', 'Imperial']} label="Units" />],
          [
            'Bordered',
            () => <ChoiceStrip items={['List', 'Grid']} label="View" variant="bordered" />,
          ],
          [
            'Accent',
            () => (
              <ChoiceStrip items={['Low', 'High', 'Urgent']} label="Priority" variant="accent" />
            ),
          ],
          ['Wide', { wide: true }],
        ],
      ),
      additions.AdaptiveSelect,
      example(
        'Select',
        {
          disabled,
          value: pick('Day', 'Week', 'Month'),
          variant,
        },
        (props, set) => (
          <Select
            {...props}
            aria-label="Range"
            onChange={(v) => set('value', v as typeof props.value)}
          >
            {options.map(({ label }) => (
              <option key={label}>{label}</option>
            ))}
          </Select>
        ),
        [
          ['Outline', {}],
          [
            'Filled',
            () => (
              <MenuChoice items={['PNG', 'JPEG', 'WebP']} label="Image format" variant="filled" />
            ),
          ],
          [
            'Quiet',
            () => (
              <MenuChoice
                items={['Newest first', 'Oldest first']}
                label="Sort order"
                variant="quiet"
              />
            ),
          ],
        ],
      ),
      additions.MultiSelect,
      example(
        'TagInput',
        {
          disabled,
          placeholder: 'Add a tag…',
          readOnly: false,
          variant: pick('soft', 'outline', 'color'),
        },
        (props) => <Tags {...props} label="Topics" />,
        [
          ['Soft', {}],
          [
            'Outline',
            () => (
              <Tags
                initial={['Web']}
                label="Categories"
                placeholder="Add category…"
                variant="outline"
              />
            ),
          ],
          [
            'Color',
            () => (
              <Tags
                initial={['Icons', 'Testing']}
                label="Skills"
                placeholder="Add skill…"
                variant="color"
              />
            ),
          ],
        ],
      ),
    ],
    title: 'Choices',
  },
  {
    Icon: MagnifyingGlassIcon,
    items: [
      additions.Search,
      additions.SearchField,
      example(
        'Typeahead',
        {
          clearable: true,
          disabled,
          icon: true,
          placeholder: 'Find a person…',
          readOnly: false,
          variant,
        },
        (props) => (
          <Typeahead
            {...people}
            {...props}
            emptyResult="No matching people"
            inputProps={{ 'aria-label': 'Find a person' }}
          />
        ),
        [
          ['Outline', {}],
          ['Filled', { placeholder: 'Assign a reviewer…', variant: 'filled' }],
          ['Inset', { icon: false, placeholder: 'Invite someone…', variant: 'inset' }],
          ['Quiet', { icon: false, placeholder: 'Add teammate…', variant: 'quiet' }],
        ],
      ),
    ],
    title: 'Search',
  },
  {
    Icon: SlidersHorizontalIcon,
    items: [
      additions.Slider,
      additions.Scrubber,
      additions.DirectManipulation,
      additions.ElasticBudget,
    ],
    title: 'Adjustments',
  },
  {
    Icon: SquaresFourIcon,
    items: [
      example(
        'Dialog',
        {
          asyncAction: true,
          confirmLabel: 'Archive',
          description: 'You can restore this project from the archive.',
          size: pick('default', 'small', 'wide'),
          title: 'Archive project?',
          tone,
        },
        (props, _, live) => (
          <DialogDemo {...props} trigger={live ? undefined : props.confirmLabel + '…'} />
        ),
        [
          [
            'Small',
            {
              confirmLabel: 'Publish',
              description: 'Your changes will be visible to everyone.',
              size: 'small',
              title: 'Publish changes?',
              tone: 'success',
            },
          ],
          ['Default', {}],
          [
            'Wide',
            {
              confirmLabel: 'Delete',
              description: 'This permanently deletes the workspace and its projects.',
              size: 'wide',
              title: 'Delete workspace?',
              tone: 'danger',
            },
          ],
        ],
      ),
      additions.SideSheet,
      example(
        'DropdownMenu',
        {
          align: pick('start', 'center', 'end'),
          disabled,
          icons: false,
          label: 'Actions',
          shortcuts: true,
        },
        ({ shortcuts, ...props }) => <MenuDemo {...props} shortcuts={shortcuts} />,
        [
          ['Text only', { shortcuts: false }],
          ['With icons', { icons: true, label: 'Files', shortcuts: false }],
          ['With shortcuts', { label: 'Project' }],
          ['End aligned', { align: 'end', label: 'More' }],
        ],
      ),
      additions.Popover,
      example(
        'Tooltip',
        {
          content: 'Duplicate',
          delay: scrub(400, { max: 800, step: 25, unit: ' ms' }),
          description: '',
          shortcut: '⌘ D',
          side: pick('top', 'right', 'bottom', 'left'),
        },
        (props, _, live) => (
          <Tooltip {...props}>
            <Button>{live ? 'Duplicate' : props.content}</Button>
          </Tooltip>
        ),
        [
          ['Label', { content: 'Refresh', shortcut: '' }],
          ['Shortcut', { side: 'bottom' }],
          [
            'Description',
            {
              content: 'Archive',
              delay: 0,
              description: 'Move this project out of the active list.',
              shortcut: '',
            },
          ],
        ],
      ),
    ],
    title: 'Overlays',
  },
  {
    Icon: ChatCircleIcon,
    items: [
      example(
        'Notification',
        {
          actionLabel: '',
          children: 'Changes merged',
          dismissible: true,
          tone: pick('neutral', 'success', 'danger', 'note', 'warning'),
        },
        (props) => <NotificationDemo key={JSON.stringify(props)} {...props} />,
        [
          ['Neutral', {}],
          ['With action', { actionLabel: 'Undo', children: 'Project archived' }],
          ['Success', { actionLabel: 'Refresh', children: 'New changes', tone: 'success' }],
        ],
      ),
      additions.Notice,
      example(
        'Note',
        {
          children: 'This merges into the release branch.',
          inlineTitle: false,
          title: '',
          tone: pick('note', 'warning', 'danger', 'success', 'neutral'),
          variant: pick('tint', 'rule', 'border'),
        },
        (props) => <Note {...props} />,
        [
          [
            'Note',
            { children: 'Each pull request gets its own preview.', title: 'Preview available' },
          ],
          ['Warning', { title: 'Non-default target', tone: 'warning' }],
          [
            'Danger',
            { children: 'Two files still have conflicts.', title: 'Merge blocked', tone: 'danger' },
          ],
          [
            'Success',
            { children: 'All required checks passed.', title: 'Ready to merge', tone: 'success' },
          ],
          [
            'Context',
            {
              children: 'Previews expire after seven days.',
              title: 'Preview lifetime',
              tone: 'neutral',
            },
          ],
          ['Compact', { children: 'Check the target branch before merging.', tone: 'warning' }],
        ],
      ),
      additions.Progress,
      additions.EmptyState,
      example(
        'Badge',
        { children: 'Published', tone, variant: pick('soft', 'outline') },
        ({ tone, ...props }) => <Badge {...props} tone={tone === 'default' ? undefined : tone} />,
        [
          ['Soft', { children: 'Draft' }],
          ['Outline', { children: 'Private', variant: 'outline' }],
          ['Success', { tone: 'success' }],
          ['Danger', { children: 'Failed', tone: 'danger' }],
        ],
      ),
    ],
    title: 'Feedback',
  },
  {
    Icon: TextTIcon,
    items: [
      example(
        'Markdown',
        {
          children:
            '# Build times\n\nCaching cut the **second build** from `8.4s` to `2.1s`.\n\n```sh title="Terminal"\nvp run build\n```\n\n<details>\n<summary>Measurements</summary>\n\n| Run | Time |\n| --- | ---: |\n| Cold | 8.4 s |\n| Cached | 2.1 s |\n\n</details>\n\n> [!TIP]\n> Run the build twice to measure the cache.',
          headingOffset: pick(1, 0, 2, 3, 4, 5),
          ligatures: true,
        },
        (props) => <Markdown {...props} />,
        [
          [
            'Callouts',
            {
              children:
                '> [!TIP]\n> Press `g` then `p` to open the preview.\n\n> [!CONTEXT]\n> Previews expire after seven days.',
            },
          ],
          [
            'Notes',
            {
              children:
                '# Release notes\n\n**Search** now matches partial titles.\n\n- [x] Index titles\n- [ ] Include descriptions',
            },
          ],
          [
            'Code',
            {
              children:
                '# Usage\n\nSet `mode` to keep the finish visible.\n\n```tsx title="Title.tsx"\n<Holo mode="always">Apollo</Holo>\n```',
            },
          ],
        ],
      ),
      additions.CodeBlock,
      example(
        'CodeEditor',
        { filename: 'playback.ts', lineNumbers: true, readOnly: false, wrap: true },
        (props) => <CodeDemo {...props} />,
        [
          ['Numbered', {}],
          ['Plain text', { filename: 'notes.txt', lineNumbers: false }],
        ],
      ),
      example(
        'MarkdownEditor',
        {
          catalog: pick('GitHub', 'Custom', 'Off'),
          headingMarkers: pick('auto', 'inline', 'hanging'),
          ligatures: true,
          placeholder: 'Write a note…',
          readOnly: false,
          toolbar: true,
          variant: pick('embedded', 'plain'),
          view: pick('Document', 'Markdown'),
        },
        (props, set, live) => (
          <EditorDemo {...props} onViewChange={live ? (view) => set('view', view) : undefined} />
        ),
        [
          ['Document', {}],
          ['Markdown', { view: 'Markdown' }],
        ],
      ),
      example(
        'EmojiPicker',
        { custom: false, disabled, iconOnly: false },
        (props) => <EmojiDemo {...props} />,
        [
          ['GitHub', {}],
          ['Custom', { custom: true }],
          ['Icon only', { iconOnly: true }],
        ],
      ),
    ],
    title: 'Text & code',
  },
  {
    Icon: ImagesIcon,
    items: [
      additions.Image,
      example(
        'Avatar',
        {
          name: profile.name,
          size: pick('medium', 'small', 'large'),
          variant: pick('squircle', 'circle', 'color'),
        },
        ({ name, ...props }) => (
          <div className="nkzw-row">
            <Avatar {...props} {...profile} />
            <Avatar {...props} name={name} />
          </div>
        ),
        [
          ['Squircle', {}],
          ['Circle', { name: 'Jun Park', size: 'large', variant: 'circle' }],
          ['Color', { name: 'Hana Ito', variant: 'color' }],
        ],
      ),
      additions.ComparisonLens,
      additions.SharedFraming,
      additions.ExplodedView,
      additions.ImageAccent,
      additions.ImageAtmosphere,
    ],
    title: 'Images',
  },
  {
    Icon: TableIcon,
    items: [
      additions.DataGrid,
      additions.DataTable,
      additions.SortableTable,
      additions.FilterInput,
      additions.Tree,
    ],
    title: 'Tables & trees',
  },
  {
    Icon: ChartLineIcon,
    items: [
      additions.LineChart,
      additions.StackedArea,
      additions.ChangeChart,
      additions.RankedBars,
      additions.LinkedExploration,
      additions.ScatterPlot,
      additions.Histogram,
      additions.InteractiveEquation,
      additions.AnimatedNumber,
    ],
    title: 'Charts',
  },
  {
    Icon: MagicWandIcon,
    items: [
      example(
        'Holo',
        {
          children: 'Apollo',
          mode: pick('hover', 'always', 'static'),
          variant: pick(...holoVariants),
        },
        (props) => <Holo {...props} />,
        [
          ['Spectrum', { mode: 'always' }],
          ['Opal', { mode: 'always', variant: 'opal' }],
          ['Prism', { mode: 'always', variant: 'prism' }],
          ['Aurora', { mode: 'always', variant: 'aurora' }],
          ['Gold leaf', { mode: 'always', variant: 'gold-leaf' }],
          ['Titanium', { mode: 'always', variant: 'titanium' }],
        ],
      ),
      example(
        'Shimmer',
        {
          example: pick('profile', 'form', 'card', 'custom'),
          loading: true,
          variant: pick(...shimmerVariants),
        },
        ({ example, ...props }) =>
          example === 'custom' ? (
            <Shimmer {...props}>
              <Disclosure title="Keyboard shortcuts">
                Press <kbd>⌘ K</kbd> or <kbd>Ctrl K</kbd> to open commands.
              </Disclosure>
            </Shimmer>
          ) : (
            <Loading {...props} example={example} />
          ),
        [
          ['Silver', {}],
          ['Pearl', { example: 'card', variant: 'pearl' }],
          ['Pulse', { example: 'form', variant: 'pulse' }],
        ],
      ),
      additions.GenerativeMark,
    ],
    title: 'Effects',
  },
];

// Adding a public component requires an example with editable props.
type Missing = Exclude<ComponentName, (typeof examples)[number]['items'][number]['name']>;
export const groups: [Missing] extends [never] ? typeof examples : Missing = examples;
export const components = groups.flatMap<(typeof groups)[number]['items'][number]>(
  (group) => group.items,
);

function MenuDemo({
  icons,
  shortcuts,
  ...props
}: {
  align: 'start' | 'center' | 'end';
  disabled: boolean;
  icons: boolean;
  label: string;
  shortcuts: boolean;
}) {
  const [selected, setSelected] = useState('');
  const symbols = [FolderIcon, PlusIcon, CopyIcon];
  return (
    <>
      <DropdownMenu
        {...props}
        action={setSelected}
        items={commands.slice(0, 3).map((item, index) => {
          const Icon = symbols[index];
          return {
            ...item,
            icon: icons ? <Icon /> : undefined,
            shortcut: shortcuts ? item.shortcut : undefined,
          };
        })}
      />
      {selected && <output>{selected}</output>}
    </>
  );
}
