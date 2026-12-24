import { MarkdownEditor } from '@nkzw/design-editor';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { ArrowRightIcon } from '@phosphor-icons/react/ArrowRight';
import { CheckIcon } from '@phosphor-icons/react/Check';
import { DeviceMobileIcon } from '@phosphor-icons/react/DeviceMobile';
import { GridFourIcon } from '@phosphor-icons/react/GridFour';
import { ListChecksIcon } from '@phosphor-icons/react/ListChecks';
import { StackSimpleIcon } from '@phosphor-icons/react/StackSimple';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { Button, CopyButton, Dialog, DropdownMenu, SegmentedControl, Select } from './index.js';
import { Markdown } from './Markdown.js';
import {
  readExport,
  summarize,
  validate,
  type MockupReview,
  type MockupOption,
  type Records,
  type Entry,
} from './mockup-model.js';
import { useReviewStore } from './mockup-storage.js';
import '#styles/layout';
import '#styles/mockups';

export type { MockupReview, MockupDecision, MockupOption } from './mockup-model.js';
type Mode = 'preview' | 'overview' | 'together';
type View = { mode: Mode; screen: string; variant: string };
type Row = ReturnType<typeof summarize>['rows'][number];
export type MockupWorkspaceProps = {
  /** Leave the host page’s URL and global keyboard shortcuts alone. */
  embedded?: boolean;
  endpoint?: string;
  render: (props: {
    choices: Readonly<Record<string, string>>;
    decision: string;
    thumbnail: boolean;
    variant: string;
  }) => ReactNode;
  /** Offer a combined preview when multiple decisions form a distinct end-to-end flow. */
  renderChoices?: (choices: Readonly<Record<string, string>>) => ReactNode;
  review: MockupReview;
};

function readView(review: MockupReview, embedded: boolean): View {
  const [base, screen, variant, mode] = location.hash.slice(1).split('/');
  if (!embedded && base === 'mockups' && screen && variant) {
    return { mode: mode === 'overview' || mode === 'together' ? mode : 'preview', screen, variant };
  }
  try {
    const saved = JSON.parse(localStorage.getItem('nkzw.mockups.' + review.id + '.view') ?? 'null');
    if (saved && review.decisions.some(({ id }) => id === saved.screen)) {
      return saved;
    }
  } catch {
    /* The queue also works without storage. */
  }
  return { mode: 'preview', screen: review.decisions[0].id, variant: '' };
}

function Snapshot({ children }: { children: () => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useLayoutEffect(() => {
    const node = ref.current!;
    const resize = new ResizeObserver(() =>
      node.style.setProperty('--nkzw-fit', String(node.clientWidth / 960)),
    );
    resize.observe(node);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: '360px',
    });
    observer.observe(node);
    return () => {
      resize.disconnect();
      observer.disconnect();
    };
  }, []);
  return (
    <div aria-hidden className="mock-fit" inert ref={ref}>
      <div>{visible && children()}</div>
    </div>
  );
}

function Import({
  replace,
  review,
}: {
  replace: (records: Records) => void;
  review: MockupReview;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<Records | null>(null);
  const [invalid, setInvalid] = useState(false);
  return (
    <>
      <input
        accept=".json,application/json"
        hidden
        onChange={async (event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (!file) {
            return;
          }
          try {
            setDraft(readExport(review, JSON.parse(await file.text())));
            setInvalid(false);
          } catch {
            setDraft(null);
            setInvalid(true);
          }
        }}
        ref={picker}
        type="file"
      />
      <Button onClick={() => picker.current?.click()}>Import JSON</Button>
      {invalid && <p role="alert">Choose a valid export from this review.</p>}
      {draft && (
        <div aria-label="Confirm import" className="nkzw-stack" role="group">
          <strong>Replace the current choices and notes?</strong>
          <p>{summarize(review, draft).summary}</p>
          <div className="nkzw-row">
            <Button onClick={() => setDraft(null)}>Cancel</Button>
            <Button onClick={() => replace(draft)} tone="danger">
              Replace decisions
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

// The initial screen depends on the URL fragment and the reader's local draft.
// Keep both out of server rendering and the matching hydration pass.
const subscribe = () => () => {};
export function MockupWorkspace(props: MockupWorkspaceProps) {
  const browser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  validate(props.review);
  if (!browser) {
    return null;
  }
  return <Workspace key={JSON.stringify([props.review.id, props.endpoint])} {...props} />;
}

function Workspace({
  embedded = false,
  endpoint,
  render,
  renderChoices,
  review,
}: MockupWorkspaceProps) {
  const { loading, problem, records, store, warning } = useReviewStore(review, endpoint);
  const { choices, exportData, rows, summary } = summarize(review, records);
  const [view, setView] = useState(() => readView(review, embedded));
  const [panel, dialog] = useState<'' | 'decisions' | 'notes' | 'discard'>('');
  const [compact, narrow] = useState(false);
  const [pendingOnly, filter] = useState(false);
  const [generation, reset] = useState(0);
  const current = rows.find((row) => row.decision.id === view.screen) ?? rows[0];
  const { decision, entry, prior } = current;
  const option =
    decision.options.find((item) => item.id === view.variant) ??
    current.selected ??
    decision.options[0];
  const overview = view.mode === 'overview';
  const renderCombined = rows.length > 1 ? renderChoices : undefined;
  const together = view.mode === 'together' && !!renderCombined;
  const open = rows.filter((row) => !row.selected);
  const index = rows.indexOf(current);
  const next = [...rows.slice(index + 1), ...rows.slice(0, index)].find((row) => !row.selected);
  const activeGroup = useRef<HTMLElement>(null);
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (overview) {
      const group = activeGroup.current;
      if (group) {
        group.closest('.mock-scroll')?.scrollTo({ top: group.offsetTop });
      }
    }
  }, [overview]);

  const navigate = useCallback(
    (row: Row, item?: MockupOption, mode: Mode = 'preview') => {
      const selected = item ?? row.selected ?? row.decision.options[0];
      const value = { mode, screen: row.decision.id, variant: selected.id };
      setView(value);
      dialog('');
      if (mode !== 'overview') {
        filter(false);
      }
      if (!embedded) {
        const hash = '#mockups/' + [value.screen, value.variant, mode].join('/');
        try {
          history.replaceState(history.state, '', hash);
        } catch {
          /* File previews can restrict history. */
        }
      }
      try {
        localStorage.setItem('nkzw.mockups.' + review.id + '.view', JSON.stringify(value));
      } catch {
        /* The decision store reports storage errors. */
      }
    },
    [embedded, review.id],
  );
  useEffect(() => {
    if (embedded) {
      return;
    }
    const read = () => {
      setView(readView(review, embedded));
      dialog('');
      filter(false);
    };
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [embedded, review]);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as Element | null;
      if (
        panel ||
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.metaKey ||
        e.isComposing ||
        !target?.closest
      ) {
        return;
      }
      if ((embedded || target !== document.body) && !root.current?.contains(target)) {
        return;
      }
      if (
        target.closest(
          'input,textarea,select,[contenteditable],.mock-canvas,[role="dialog"],[role="menu"]',
        )
      ) {
        return;
      }
      if ((together || overview) && e.key === 'Escape') {
        navigate(current, option);
      }
      if (overview || together) {
        return;
      }
      const delta = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
      const { options } = decision;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        navigate(
          current,
          options[(options.indexOf(option) + delta + options.length) % options.length],
        );
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        navigate(rows[(index + delta + rows.length) % rows.length]);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, decision, embedded, index, navigate, option, overview, panel, root, rows, together]);

  function change(row: Row, patch: Entry) {
    const updated = { ...records };
    delete updated[row.key];
    const value = { ...row.entry, ...patch };
    if (value.choice || value.note || value.revise) {
      updated[row.key] = value;
    }
    store.edit(updated);
  }
  function pick(row: Row, item: MockupOption) {
    const chosen = row.selected === item;
    return (
      <Button
        aria-label={(chosen ? 'Clear ' : 'Choose ') + item.label}
        aria-pressed={chosen}
        className="mock-pick"
        icon={chosen ? <CheckIcon weight="bold" /> : undefined}
        onClick={() => change(row, { choice: chosen ? undefined : item.id, revise: false })}
        tone={chosen ? 'success' : undefined}
      >
        {chosen ? 'Chosen' : 'Choose'}
      </Button>
    );
  }
  function preview(row: Row, item: MockupOption, thumbnail: boolean) {
    const id = row.decision.id;
    return render({
      choices: { ...choices, [id]: item.id },
      decision: id,
      thumbnail,
      variant: item.id,
    });
  }
  const noteLabel = 'Notes on ' + decision.title.toLowerCase();
  const notes = (
    <div className="mock-note nkzw-stack" data-nkzw-gap="8">
      {prior && !current.selected && (
        <div className="mock-prior">
          <strong>Previous decision</strong>
          <span>
            {decision.options.find((item) => item.id === prior.choice)?.label ??
              prior.choice ??
              (prior.revise ? 'Changes requested' : 'Open')}
          </span>
          {prior.note && <Markdown headingOffset={2}>{prior.note}</Markdown>}
        </div>
      )}
      <strong>{noteLabel}</strong>
      <MarkdownEditor
        ariaLabel={noteLabel}
        key={current.key}
        onChange={(note) => change(current, { note })}
        placeholder="What would you change?"
        toolbar={false}
        value={entry.note ?? ''}
      />
      <Button
        aria-pressed={!!entry.revise}
        onClick={() => change(current, { choice: undefined, revise: !entry.revise })}
        tone={entry.revise ? 'danger' : undefined}
      >
        {entry.revise ? 'Withdraw request' : 'Request changes'}
      </Button>
    </div>
  );
  const decisions = (
    <Button icon={<ListChecksIcon />} onClick={() => dialog('decisions')}>
      Decisions
    </Button>
  );
  const restart = () => reset((n) => n + 1);
  const toggle = (
    <Button
      icon={overview || together ? undefined : <GridFourIcon />}
      onClick={() => navigate(current, option, overview || together ? 'preview' : 'overview')}
    >
      {overview || together ? 'Preview' : 'Overview'}
    </Button>
  );
  return (
    <div className="mock-host" data-nkzw="auto" ref={root}>
      {(warning || problem) && (
        <div className="mock-error" role="alert">
          {warning}
          {problem === 'conflict' ? (
            <>
              Shared decisions changed. Export your draft before reloading.
              <Button onClick={() => dialog('discard')}>Reload shared decisions</Button>
            </>
          ) : problem === 'offline' ? (
            <>
              Couldn’t sync decisions.<Button onClick={() => void store.load()}>Retry</Button>
            </>
          ) : null}
        </div>
      )}
      <div aria-busy={loading} className="mock-shell" inert={!!loading}>
        <aside className="mock-side">
          <div className="mock-side-title">
            <strong>{review.title}</strong>
            <span>
              {rows.length - open.length} of {rows.length}
            </span>
          </div>
          <nav aria-label="Decisions">
            {rows.map((row) => (
              <button
                aria-current={!together && current === row ? 'page' : undefined}
                key={row.key}
                onClick={() => navigate(row)}
                type="button"
              >
                {row.decision.icon}
                <span>
                  {row.decision.title}
                  <small>{row.state}</small>
                </span>
                {row.selected && <CheckIcon size={16} weight="bold" />}
              </button>
            ))}
          </nav>
          {renderCombined && (
            <Button
              aria-pressed={together}
              icon={<StackSimpleIcon />}
              onClick={() => navigate(current, option, together ? 'preview' : 'together')}
            >
              Combined preview
            </Button>
          )}
          <div className="mock-grow" />
          {!together && notes}
          {decisions}
        </aside>
        <div className="mock-main">
          <div className="mock-toolbar">
            {overview ? (
              <strong>Overview</strong>
            ) : together ? (
              <strong>Combined preview</strong>
            ) : (
              <Select
                aria-label="Decision"
                onChange={(id) => navigate(rows.find((row) => row.decision.id === id) ?? current)}
                value={decision.id}
                variant="quiet"
              >
                {rows.map((row) => (
                  <option key={row.key} value={row.decision.id}>
                    {row.decision.title}
                  </option>
                ))}
              </Select>
            )}
            {!together && (
              <div className="mock-options">
                {overview ? (
                  <SegmentedControl
                    label="Filter decisions"
                    onChange={(id) => filter(id === 'open')}
                    options={[
                      { label: 'All decisions', value: 'all' },
                      { label: 'Needs review (' + open.length + ')', value: 'open' },
                    ]}
                    value={pendingOnly ? 'open' : 'all'}
                  />
                ) : (
                  decision.options.length > 1 && (
                    <SegmentedControl
                      label="Preview"
                      onChange={(id) =>
                        navigate(
                          current,
                          decision.options.find((item) => item.id === id),
                        )
                      }
                      options={decision.options.map((item) => ({
                        label: item.label,
                        value: item.id,
                      }))}
                      value={option.id}
                    />
                  )
                )}
              </div>
            )}
            <div className="mock-tools">
              {!overview && (
                <>
                  <Button
                    aria-label="Reset preview"
                    icon={<ArrowCounterClockwiseIcon />}
                    iconOnly
                    onClick={restart}
                    title="Reset preview"
                    variant="quiet"
                  />
                  <Button
                    aria-label="Narrow preview"
                    aria-pressed={compact}
                    icon={<DeviceMobileIcon />}
                    iconOnly
                    onClick={() => narrow(!compact)}
                    title="Narrow preview"
                    variant="quiet"
                  />
                </>
              )}
              {toggle}
              <div className="mock-mobile">
                <DropdownMenu
                  action={(id) => {
                    if (id === 'reset') {
                      restart();
                    } else if (id === 'together') {
                      navigate(current, option, 'together');
                    } else {
                      dialog(id === 'notes' ? 'notes' : 'decisions');
                    }
                  }}
                  align="end"
                  items={[
                    { label: 'Decisions', value: 'decisions' },
                    ...(!together ? [{ label: 'Notes', value: 'notes' }] : []),
                    ...(renderCombined && !together
                      ? [{ label: 'Combined preview', value: 'together' }]
                      : []),
                    ...(!overview ? [{ label: 'Reset preview', value: 'reset' }] : []),
                  ]}
                  label="More"
                />
              </div>
            </div>
          </div>
          {overview ? (
            <div className="mock-scroll">
              <div className="mock-overview">
                {pendingOnly && !open.length && (
                  <Button onClick={() => filter(false)}>Show all decisions</Button>
                )}
                {(pendingOnly ? open : rows).map((row) => (
                  <section key={row.key} ref={current === row ? activeGroup : undefined}>
                    <div className="mock-heading">
                      <h2>{row.decision.title}</h2>
                      <span className="mock-status">{row.decision.task}</span>
                      <Button
                        onClick={() => {
                          navigate(row, current === row ? option : undefined, 'overview');
                          dialog('notes');
                        }}
                        variant="quiet"
                      >
                        {row.entry.note ? 'Edit note' : 'Add note'}
                      </Button>
                    </div>
                    <div
                      className="mock-tiles"
                      style={
                        {
                          '--nkzw-columns': Math.min(row.decision.options.length, 3),
                        } as React.CSSProperties
                      }
                    >
                      {row.decision.options.map((item) => (
                        <div
                          className="mock-tile"
                          data-picked={row.selected === item}
                          key={item.id}
                        >
                          <div className="mock-snapshot">
                            <Snapshot>{() => preview(row, item, true)}</Snapshot>
                            <button
                              aria-label={'Open ' + item.label}
                              onClick={() => navigate(row, item)}
                              type="button"
                            />
                          </div>
                          <div className="mock-line">
                            <strong>{item.label}</strong>
                            {pick(row, item)}
                          </div>
                          {item.description && <p>{item.description}</p>}
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="mock-stage" data-narrow={compact}>
                <div
                  className="mock-canvas"
                  key={[current.key, option.id, together, generation].join('/')}
                >
                  {together ? renderCombined(choices) : preview(current, option, false)}
                </div>
              </div>
              <div className="mock-footer">
                {together ? (
                  <div className="mock-wrap">
                    {rows.map((row) => (
                      <Button key={row.key} onClick={() => navigate(row)} variant="quiet">
                        {row.decision.title +
                          ' · ' +
                          (row.selected?.label ?? row.decision.options[0].label + ' (default)')}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="mock-caption">
                      <strong>{decision.task}</strong>
                      <span>{option.description}</span>
                    </div>
                    <div className="mock-tools">
                      {pick(current, option)}
                      {next ? (
                        <Button
                          icon={<ArrowRightIcon />}
                          iconPosition="end"
                          onClick={() => navigate(next)}
                        >
                          Next
                        </Button>
                      ) : (
                        <Button onClick={() => dialog('decisions')}>Review choices</Button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      <Dialog
        onOpenChange={(open) => {
          if (!open) {
            dialog('');
          }
        }}
        open={!!panel}
        title={
          panel === 'notes'
            ? decision.title
            : panel === 'discard'
              ? 'Discard this draft?'
              : 'Decisions'
        }
      >
        {panel === 'notes' ? (
          notes
        ) : panel === 'discard' ? (
          <div className="nkzw-row">
            <Button onClick={() => dialog('')}>Cancel</Button>
            <Button
              onClick={() => {
                dialog('');
                void store.load(true);
              }}
              tone="danger"
            >
              Discard and reload
            </Button>
          </div>
        ) : panel === 'decisions' ? (
          <div className="mock-summary nkzw-stack" data-nkzw-gap="16">
            {rows.map((row) => (
              <div className="mock-record" key={row.key}>
                <div className="mock-line">
                  <strong>{row.decision.title}</strong>
                  <Button onClick={() => navigate(row)}>{row.state}</Button>
                </div>
                {row.entry.note && <Markdown headingOffset={2}>{row.entry.note}</Markdown>}
              </div>
            ))}
            <div className="mock-line">
              <CopyButton text={summary}>Copy decisions</CopyButton>
              <a
                className="nkzw-button"
                download={review.id + '.json'}
                href={
                  'data:application/json;charset=utf-8,' +
                  encodeURIComponent(JSON.stringify(exportData, null, 2))
                }
              >
                Export JSON
              </a>
              <Import
                replace={(records) => {
                  store.edit(records);
                  dialog('');
                }}
                review={review}
              />
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
