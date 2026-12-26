import { MarkdownEditor } from '@nkzw/design-editor';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { ArrowLeftIcon } from '@phosphor-icons/react/ArrowLeft';
import { ArrowRightIcon } from '@phosphor-icons/react/ArrowRight';
import { CheckIcon } from '@phosphor-icons/react/Check';
import { DeviceMobileIcon } from '@phosphor-icons/react/DeviceMobile';
import { GridFourIcon } from '@phosphor-icons/react/GridFour';
import { KeyboardIcon } from '@phosphor-icons/react/Keyboard';
import { ListChecksIcon } from '@phosphor-icons/react/ListChecks';
import { StackSimpleIcon } from '@phosphor-icons/react/StackSimple';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  Button,
  CopyButton,
  Dialog,
  DropdownMenu,
  Popover,
  SegmentedControl,
  Select,
} from './index.js';
import { useMessages } from './locale.js';
import { Markdown } from './Markdown.js';
import {
  readExport,
  summarize,
  validate,
  type MockupReview,
  type Records,
  type Entry,
} from './mockup-model.js';
import { useReviewStore } from './mockup-storage.js';
import '#styles/layout';
import '#styles/mockups';

export type { MockupReview, MockupDecision, MockupOption } from './mockup-model.js';
type Mode = 'preview' | 'overview' | 'together' | 'choices' | 'chosen';
type View = { mode: Mode; screen: string; variant: string };
type Row = ReturnType<typeof summarize>['rows'][number];
type Option = Row['decision']['options'][number];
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
  /** Keep lightweight, content-sized previews mounted so scrolling never swaps their height. */
  thumbnailMode?: 'fit' | 'natural';
};

function readView(review: MockupReview, embedded: boolean): View {
  const [base, screen, variant, mode] = location.hash.slice(1).split('/');
  if (!embedded && base === 'mockups' && screen && variant) {
    return {
      mode:
        mode === 'overview' || mode === 'together' || mode === 'choices' || mode === 'chosen'
          ? mode
          : 'preview',
      screen,
      variant,
    };
  }
  try {
    const saved = JSON.parse(localStorage.getItem('nkzw.mockups.' + review.id + '.view') ?? 'null');
    if (saved && review.decisions.some(({ id }) => id === saved.screen)) {
      return saved;
    }
  } catch {
    /* The queue also works without storage. */
  }
  return {
    mode: review.decisions.length > 1 ? 'overview' : 'preview',
    screen: review.decisions[0].id,
    variant: '',
  };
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
  const m = useMessages();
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
      <Button onClick={() => picker.current?.click()}>{m.importJSON}</Button>
      {invalid && <p role="alert">{m.invalidExport}</p>}
      {draft && (
        <div aria-label={m.confirmImport} className="nkzw-stack" role="group">
          <strong>{m.replaceChoices}</strong>
          <p>{summarize(review, draft, m).summary}</p>
          <div className="nkzw-row">
            <Button onClick={() => setDraft(null)}>{m.cancel}</Button>
            <Button onClick={() => replace(draft)} tone="danger">
              {m.replaceDecisions}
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
  return (
    <Workspace key={JSON.stringify([props.review.id, props.endpoint, props.embedded])} {...props} />
  );
}

function useReviewKeys(
  root: React.RefObject<HTMLDivElement | null>,
  embedded: boolean,
  disabled: boolean,
  handle: (event: KeyboardEvent, target: Element) => void,
) {
  useEffect(() => {
    if (disabled) {
      return;
    }
    function onKey(e: KeyboardEvent) {
      const target = e.target as Element | null;
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        (e.shiftKey && e.key !== '?') ||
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
          'input:not([type="radio"]),textarea,select,[contenteditable],.mock-canvas,[role="dialog"],[role="menu"],[role="slider"]',
        )
      ) {
        return;
      }
      handle(e, target);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [disabled, embedded, handle, root]);
}

function Workspace({
  embedded = false,
  endpoint,
  render,
  renderChoices,
  review,
  thumbnailMode = 'fit',
}: MockupWorkspaceProps) {
  const m = useMessages();
  const shortcuts = [
    { keys: '← →', label: m.browseOptions },
    { keys: '↑ ↓ / K J', label: m.switchDecision },
    { keys: 'Enter', label: m.focusedDesign },
    { keys: 'N', label: m.nextOpen },
    { keys: 'O', label: m.overview },
    { keys: 'C', label: m.reviewChoices },
    { keys: 'Esc', label: m.gridOrPreview },
    { keys: '?', label: m.keyboardShortcuts },
  ];
  const { loading, problem, records, store, warning } = useReviewStore(review, endpoint, embedded);
  const { choices, exportData, rows, summary } = summarize(review, records, m);
  const [view, setView] = useState(() => readView(review, embedded));
  const [panel, dialog] = useState<'' | 'shortcuts' | 'decisions' | 'notes' | 'discard'>('');
  const [compact, narrow] = useState(false);
  const [pendingOnly, filter] = useState(false);
  const [generation, reset] = useState(0);
  const current = rows.find((row) => row.decision.id === view.screen) ?? rows[0];
  const { decision, entry, prior } = current;
  const picked = rows.filter((row) => row.selected);
  const chosen = view.mode === 'chosen' && !!current.selected;
  const gallery = view.mode === 'choices' || (view.mode === 'chosen' && !chosen);
  const choiceIndex = picked.indexOf(current);
  const option = chosen
    ? current.selected!
    : (decision.options.find((item) => item.id === view.variant) ??
      current.selected ??
      decision.options[0]);
  const overview = view.mode === 'overview';
  const renderCombined = rows.length > 1 ? renderChoices : undefined;
  const together = view.mode === 'together' && !!renderCombined;
  const open = rows.filter((row) => !row.selected);
  const visibleRows = pendingOnly ? open : rows;
  const index = rows.indexOf(current);
  const next = [...rows.slice(index + 1), ...rows.slice(0, index)].find((row) => !row.selected);
  const restoreFocus = useRef(false);
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const grid = root.current?.querySelector('.mock-scroll');
    if (!grid) {
      return;
    }
    const tile = grid.querySelector<HTMLButtonElement>('.mock-snapshot > button[data-current]');
    const group = tile?.closest<HTMLElement>(overview ? 'section' : '.mock-tile');
    grid.scrollTop = group?.offsetTop ?? 0;
    if (restoreFocus.current) {
      restoreFocus.current = false;
      tile?.focus({ preventScroll: true });
    }
  }, [overview, gallery]);

  function navigate(row: Row, item?: Option, mode: Mode = 'preview') {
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
  }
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
  useReviewKeys(root, embedded, !!panel || !!loading, (e, target) => {
    const key = e.key.toLowerCase();
    const horizontal = key === 'arrowleft' || key === 'arrowright';
    const vertical = key === 'arrowup' || key === 'arrowdown' || key === 'j' || key === 'k';
    if (e.repeat && !horizontal && !vertical) {
      return;
    }
    if (key === '?') {
      dialog('shortcuts');
    } else if (key === 'o') {
      navigate(current, option, 'overview');
    } else if (key === 'c') {
      navigate(current, option, 'choices');
    } else if (key === 'n' && next) {
      navigate(next);
    } else if (key === 'escape') {
      restoreFocus.current = !gallery && !together && !overview;
      navigate(
        current,
        option,
        chosen ? 'choices' : gallery || together || overview ? 'preview' : 'overview',
      );
    } else if ((horizontal || vertical) && !together) {
      if (target.closest('[role="radiogroup"]') && key.startsWith('arrow')) {
        return;
      }
      const delta = key === 'arrowleft' || key === 'arrowup' || key === 'k' ? -1 : 1;
      if (gallery || overview) {
        const buttons = Array.from(
          root.current!.querySelectorAll<HTMLButtonElement>('.mock-snapshot > button'),
        );
        const focused = buttons.indexOf(target as HTMLButtonElement);
        if (!buttons.length) {
          return;
        }
        let destination = (focused + delta + buttons.length) % buttons.length;
        if (focused < 0) {
          destination = Math.max(
            0,
            buttons.findIndex((button) => button.hasAttribute('data-current')),
          );
        } else if (overview && vertical) {
          const groups = Array.from(root.current!.querySelectorAll('.mock-overview > section'));
          const group = groups.indexOf(target.closest('section')!);
          const nextGroup = groups[(group + delta + groups.length) % groups.length];
          const column = buttons
            .filter((button) => groups[group].contains(button))
            .indexOf(target as HTMLButtonElement);
          const options = buttons.filter((button) => nextGroup.contains(button));
          destination = buttons.indexOf(options[Math.min(column, options.length - 1)]);
        }
        buttons[destination].focus();
      } else if (chosen) {
        navigate(
          picked[(choiceIndex + delta + picked.length) % picked.length],
          undefined,
          'chosen',
        );
      } else if (horizontal) {
        const { options } = decision;
        navigate(
          current,
          options[(options.indexOf(option) + delta + options.length) % options.length],
        );
      } else {
        navigate(rows[(index + delta + rows.length) % rows.length]);
      }
    } else {
      return;
    }
    e.preventDefault();
  });

  function change(row: Row, patch: Entry) {
    const updated = { ...records };
    delete updated[row.key];
    const value = { ...row.entry, ...patch };
    if (value.choice || value.note || value.revise) {
      updated[row.key] = value;
    }
    store.edit(updated);
  }
  function pick(row: Row, item: Option) {
    const chosen = row.selected === item;
    return (
      <Button
        aria-label={chosen ? m.clearOption(item.name) : m.chooseOption(item.name)}
        aria-pressed={chosen}
        className="mock-pick"
        icon={chosen ? <CheckIcon weight="bold" /> : undefined}
        onClick={() => change(row, { choice: chosen ? undefined : item.id, revise: false })}
        tone={chosen ? 'success' : undefined}
      >
        {chosen ? m.chosen : m.choose}
      </Button>
    );
  }
  function preview(row: Row, item: Option, thumbnail: boolean) {
    const id = row.decision.id;
    return render({
      choices: { ...choices, [id]: item.id },
      decision: id,
      thumbnail,
      variant: item.id,
    });
  }
  const noteLabel = m.notesOn(decision.title.toLowerCase());
  const notes = (
    <div className="mock-note nkzw-stack" data-nkzw-gap="8">
      {prior && !current.selected && (
        <div className="mock-prior">
          <strong>{m.previousDecision}</strong>
          <span>
            {decision.options.find((item) => item.id === prior.choice)?.label ??
              prior.choice ??
              (prior.revise ? m.changesRequested : m.open)}
          </span>
          {prior.note && <Markdown headingOffset={2}>{prior.note}</Markdown>}
        </div>
      )}
      <strong>{noteLabel}</strong>
      <MarkdownEditor
        aria-label={noteLabel}
        key={current.key}
        onChange={(note) => change(current, { note })}
        placeholder={m.notePlaceholder}
        toolbar={false}
        value={entry.note ?? ''}
      />
      <Button
        aria-pressed={!!entry.revise}
        onClick={() => change(current, { choice: undefined, revise: !entry.revise })}
        tone={entry.revise ? 'danger' : undefined}
      >
        {entry.revise ? m.withdraw : m.requestChanges}
      </Button>
    </div>
  );
  const decisions = (
    <Popover
      align="end"
      className="nkzw-mock-decisions"
      label={m.decisions}
      onOpenChange={(open) => dialog(open ? 'decisions' : '')}
      open={panel === 'decisions'}
      title={m.decisions}
      trigger={
        <Button aria-label={m.decisions} icon={<ListChecksIcon />} iconOnly title={m.decisions} />
      }
    >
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
          <CopyButton text={summary}>{m.copyDecisions}</CopyButton>
          <a
            className="nkzw-button"
            download={review.id + '.json'}
            href={
              'data:application/json;charset=utf-8,' +
              encodeURIComponent(JSON.stringify(exportData, null, 2))
            }
          >
            {m.exportJSON}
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
    </Popover>
  );
  const restart = () => reset((n) => n + 1);
  const toggle = (
    <Button
      icon={overview || together ? undefined : <GridFourIcon />}
      onClick={() =>
        navigate(
          current,
          option,
          chosen ? 'choices' : overview || together ? 'preview' : 'overview',
        )
      }
    >
      {chosen ? m.choices : overview || together ? m.preview : m.overview}
    </Button>
  );
  function recommendation(row: Row, item?: Option) {
    const advice = row.data.recommendation;
    if (!advice || (item && advice.option !== item.id)) {
      return null;
    }
    return (
      <p className="mock-recommendation">
        <b>
          {m.recommended}
          {!item && ' · ' + advice.letter + ' · ' + advice.label}
        </b>
        {' — ' + advice.reason}
      </p>
    );
  }
  function tile(row: Row, item: Option) {
    return (
      <div
        className="mock-tile"
        data-picked={!gallery && row.selected === item}
        key={row.key + '/' + item.id}
      >
        <div className="mock-snapshot">
          {thumbnailMode === 'natural' ? (
            <div aria-hidden className="mock-natural" inert>
              {preview(row, item, true)}
            </div>
          ) : (
            <Snapshot>{() => preview(row, item, true)}</Snapshot>
          )}
          <button
            aria-label={m.openOption((gallery ? row.decision.title + ' · ' : '') + item.name)}
            data-current={(current === row && (gallery || option === item)) || undefined}
            onClick={() => navigate(row, item, gallery ? 'chosen' : 'preview')}
            type="button"
          />
        </div>
        <div className="mock-line">
          <strong>{gallery ? row.decision.title : item.name}</strong>
          {gallery ? (
            <Button onClick={() => navigate(row, item)}>{m.compare}</Button>
          ) : (
            pick(row, item)
          )}
        </div>
        {gallery ? <p>{item.name}</p> : item.description && <p>{item.description}</p>}
        {!gallery && recommendation(row, item)}
      </div>
    );
  }
  return (
    <div className="mock-host" data-nkzw="auto" ref={root}>
      {(warning || problem) && (
        <div className="mock-error" role="alert">
          {warning && m[warning]}
          {problem === 'conflict' ? (
            <>
              {m.conflict}
              <Button onClick={() => dialog('discard')}>{m.reloadShared}</Button>
            </>
          ) : problem === 'offline' ? (
            <>
              {m.syncFailure}
              <Button onClick={() => void store.load()}>{m.retry}</Button>
            </>
          ) : null}
        </div>
      )}
      <div aria-busy={loading} className="mock-shell" inert={!!loading}>
        <aside className="mock-side">
          <div className="mock-side-title">
            <strong>{review.title}</strong>
            <span>{m.itemCount(String(rows.length - open.length), String(rows.length))}</span>
          </div>
          <nav aria-label={m.decisions}>
            {rows.map((row) => (
              <button
                aria-current={!gallery && !together && current === row ? 'page' : undefined}
                key={row.key}
                onClick={() =>
                  navigate(
                    row,
                    undefined,
                    (chosen || gallery) && row.selected ? 'chosen' : 'preview',
                  )
                }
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
          <Button
            aria-pressed={gallery || chosen}
            icon={<GridFourIcon />}
            onClick={() => navigate(current, option, 'choices')}
          >
            {m.reviewChoices}
          </Button>
          {renderCombined && (
            <Button
              aria-pressed={together}
              icon={<StackSimpleIcon />}
              onClick={() => navigate(current, option, together ? 'preview' : 'together')}
            >
              {m.combinedPreview}
            </Button>
          )}
          <div className="mock-grow" />
          {!together && !gallery && notes}
          <Button icon={<KeyboardIcon />} onClick={() => dialog('shortcuts')} variant="quiet">
            {m.keyboardShortcuts}
          </Button>
        </aside>
        <div className="mock-main">
          <div className="mock-toolbar">
            {gallery ? (
              <strong>{m.reviewChoices}</strong>
            ) : chosen ? (
              <strong>
                {decision.title} · {option.name}
              </strong>
            ) : overview ? (
              <strong>{m.overview}</strong>
            ) : together ? (
              <strong>{m.combinedPreview}</strong>
            ) : (
              <Select
                aria-label={m.decision}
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
            {!together && !gallery && !chosen && (
              <div className="mock-options">
                {overview ? (
                  <SegmentedControl
                    label={m.filterDecisions}
                    onChange={(id) => filter(id === 'open')}
                    options={[
                      { label: m.allDecisions, value: 'all' },
                      { label: m.needsReview(String(open.length)), value: 'open' },
                    ]}
                    value={pendingOnly ? 'open' : 'all'}
                  />
                ) : (
                  decision.options.length > 1 && (
                    <SegmentedControl
                      label={m.preview}
                      onChange={(id) =>
                        navigate(
                          current,
                          decision.options.find((item) => item.id === id),
                        )
                      }
                      options={decision.options.map((item) => ({
                        label: item.name,
                        value: item.id,
                      }))}
                      value={option.id}
                    />
                  )
                )}
              </div>
            )}
            <div className="mock-tools">
              {!overview && !gallery && (
                <>
                  <Button
                    aria-label={m.resetPreview}
                    icon={<ArrowCounterClockwiseIcon />}
                    iconOnly
                    onClick={restart}
                    title={m.resetPreview}
                    variant="quiet"
                  />
                  <Button
                    aria-label={m.narrowPreview}
                    aria-pressed={compact}
                    icon={<DeviceMobileIcon />}
                    iconOnly
                    onClick={() => narrow(!compact)}
                    title={m.narrowPreview}
                    variant="quiet"
                  />
                </>
              )}
              {toggle}
              {decisions}
              <div className="mock-mobile">
                <DropdownMenu
                  action={(id) => {
                    if (id === 'reset') {
                      restart();
                    } else if (id === 'together') {
                      navigate(current, option, 'together');
                    } else if (id === 'choices') {
                      navigate(current, option, 'choices');
                    } else {
                      dialog(id === 'notes' ? 'notes' : 'shortcuts');
                    }
                  }}
                  align="end"
                  items={[
                    ...(!gallery && !chosen ? [{ label: m.reviewChoices, value: 'choices' }] : []),
                    { label: m.keyboardShortcuts, value: 'shortcuts' },
                    ...(!together && !gallery ? [{ label: m.notes, value: 'notes' }] : []),
                    ...(renderCombined && !together
                      ? [{ label: m.combinedPreview, value: 'together' }]
                      : []),
                    ...(!overview && !gallery ? [{ label: m.resetPreview, value: 'reset' }] : []),
                  ]}
                  label={m.more}
                />
              </div>
            </div>
          </div>
          {gallery ? (
            <div className="mock-scroll">
              {picked.length ? (
                <div className="mock-tiles nkzw-mock-choices">
                  {picked.map((row) => tile(row, row.selected!))}
                </div>
              ) : (
                <div className="nkzw-panel nkzw-row nkzw-between">
                  {m.chooseInOverview}
                  <Button onClick={() => navigate(current, option, 'overview')}>
                    {m.browseDesigns}
                  </Button>
                </div>
              )}
            </div>
          ) : overview ? (
            <div className="mock-scroll">
              <div className="mock-overview">
                {pendingOnly && !open.length && (
                  <Button onClick={() => filter(false)}>{m.showAll}</Button>
                )}
                {visibleRows.map((row) => (
                  <section key={row.key}>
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
                        {row.entry.note ? m.editNote : m.addNote}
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
                      {row.decision.options.map((item) => tile(row, item))}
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
                {chosen ? (
                  <>
                    <Button onClick={() => navigate(current, option)}>{m.compare}</Button>
                    <div className="mock-tools">
                      <Button
                        disabled={!choiceIndex}
                        icon={<ArrowLeftIcon />}
                        onClick={() => navigate(picked[choiceIndex - 1], undefined, 'chosen')}
                      >
                        {m.previous}
                      </Button>
                      <span>{m.itemCount(String(choiceIndex + 1), String(picked.length))}</span>
                      <Button
                        disabled={choiceIndex === picked.length - 1}
                        icon={<ArrowRightIcon />}
                        iconPosition="end"
                        onClick={() => navigate(picked[choiceIndex + 1], undefined, 'chosen')}
                      >
                        {m.next}
                      </Button>
                    </div>
                  </>
                ) : together ? (
                  <div className="mock-wrap">
                    {rows.map((row) => (
                      <Button key={row.key} onClick={() => navigate(row)} variant="quiet">
                        {row.decision.title +
                          ' · ' +
                          (row.selected?.name ?? m.defaultOption(row.decision.options[0].name))}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="mock-caption">
                      <strong>{decision.task}</strong>
                      {decision.options.length === 1 && <span>{option.name}</span>}
                      {option.description && <span>{option.description}</span>}
                      {recommendation(current)}
                    </div>
                    <div className="mock-tools">
                      {pick(current, option)}
                      {next ? (
                        <Button
                          icon={<ArrowRightIcon />}
                          iconPosition="end"
                          onClick={() => navigate(next)}
                        >
                          {m.next}
                        </Button>
                      ) : (
                        <Button onClick={() => navigate(current, option, 'choices')}>
                          {m.reviewChoices}
                        </Button>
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
        open={!!panel && panel !== 'decisions'}
        size={panel === 'shortcuts' ? 'small' : 'default'}
        title={
          panel === 'notes'
            ? decision.title
            : panel === 'discard'
              ? m.discardDraft
              : m.keyboardShortcuts
        }
      >
        {panel === 'notes' ? (
          notes
        ) : panel === 'discard' ? (
          <div className="nkzw-row">
            <Button onClick={() => dialog('')}>{m.cancel}</Button>
            <Button
              onClick={() => {
                dialog('');
                void store.load(true);
              }}
              tone="danger"
            >
              {m.discardReload}
            </Button>
          </div>
        ) : panel === 'shortcuts' ? (
          <div className="nkzw-shortcuts">
            <div>
              {shortcuts.map(({ keys, label }) => (
                <div className="nkzw-row nkzw-between" key={label}>
                  {label}
                  <kbd>{keys}</kbd>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
