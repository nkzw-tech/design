import { Button, Checkbox, SearchField, Select, SegmentedControl } from '@nkzw/design';
import { ArrowRightIcon } from '@phosphor-icons/react/ArrowRight';
import { ArrowsClockwiseIcon } from '@phosphor-icons/react/ArrowsClockwise';
import { CaretRightIcon } from '@phosphor-icons/react/CaretRight';
import { CheckIcon } from '@phosphor-icons/react/Check';
import { FolderSimpleIcon } from '@phosphor-icons/react/FolderSimple';
import { GearIcon } from '@phosphor-icons/react/Gear';
import { GitBranchIcon } from '@phosphor-icons/react/GitBranch';
import { GitPullRequestIcon } from '@phosphor-icons/react/GitPullRequest';
import { useState } from 'react';
import { requests, previewLines } from './requests.js';
import { reviewDefaults, ReviewSettings, type ReviewOptions } from './ReviewSettings.js';
declare const __CODIFF_LINES__: Record<
  string,
  Array<{ content: string; htmlStyle?: Record<string, string> }>
>;
function Code({ text }: { text: string }) {
  return (
    __CODIFF_LINES__[text]?.map(({ content, htmlStyle }, index) => (
      <span key={index} style={htmlStyle}>
        {content}
      </span>
    )) ?? text
  );
}
function folder(name: string) {
  return name.endsWith('.test.ts') ? 'tests' : name.endsWith('tsx') ? 'components' : 'catalog';
}
type Cell = { line: string; new: string | number; old: string | number };
export function Codiff() {
  const [mode, show] = useState('Review');
  const [options, setOptions] = useState(reviewDefaults);
  function change(patch: Partial<ReviewOptions>) {
    setOptions((previous) => ({ ...previous, ...patch }));
  }
  const [current, select] = useState(0);
  const [settings, configure] = useState(false);
  const [query, search] = useState('');
  const [done, record] = useState(() => requests.map((request) => request.files.map(() => false)));

  const [index, set] = useState(0);
  const request = requests[current];
  const inbox = requests.flatMap(({ branch, id, title }, i) =>
    !options.hideReviewed || !done[i].every(Boolean) ? [{ branch, i, id, title }] : [],
  );
  inbox.sort((a, b) =>
    options.order === 'Title'
      ? a.title.localeCompare(b.title)
      : options.order === 'Newest first'
        ? b.id - a.id
        : a.id - b.id,
  );
  const results = inbox.filter(({ branch, title }) =>
    (title + ' ' + branch).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="diff">
      <div className="appBar">
        <SegmentedControl
          label="Codiff view"
          onChange={show}
          options={['Inbox', 'Review'].map((value) => ({ label: value, value }))}
          value={mode}
        />
        <span className="branch">
          <GitBranchIcon />
          {request.branch}
        </span>
        <div className="grow" />
        {mode === 'Review' && (
          <Select
            aria-label="Diff view"
            onChange={(layout) => change({ layout })}
            value={options.layout}
          >
            <option>Inline</option>
            <option>Split</option>
          </Select>
        )}
        <Button icon={<GearIcon />} iconOnly onClick={() => configure(true)}>
          Codiff settings
        </Button>
      </div>
      <ReviewSettings
        change={change}
        inbox={
          <div className="inbox">
            {inbox.map(({ branch, id, title }) => (
              <div key={id}>
                <GitPullRequestIcon size={16} />
                <span>
                  {title}{' '}
                  <small>
                    #{id}
                    {options.branches && ' · ' + branch}
                  </small>
                </span>
              </div>
            ))}
            {!inbox.length && <p>No pull requests to review</p>}
          </div>
        }
        onOpenChange={configure}
        open={settings}
        options={options}
        preview={<Patch lines={previewLines} options={options} />}
      />
      {mode === 'Inbox' ? (
        <div className="inbox">
          <div className="filebar">
            <strong>Pull requests</strong>
            <div className="grow" />
            <SearchField icon label="Filter pull requests" onChange={search} value={query} />
          </div>
          {results.map(({ branch, i, id, title }) => (
            <button
              key={id}
              onClick={() => {
                select(i);
                set(Math.max(0, done[i].indexOf(false)));
                show('Review');
              }}
              type="button"
            >
              <GitPullRequestIcon size={20} />
              <span>
                <strong>{title}</strong>
                <small>
                  #{id}
                  {options.branches && ' · ' + branch}
                </small>
              </span>
              <span className="grow" />
              <span>
                {done[i].filter(Boolean).length} of {done[i].length} viewed
              </span>
              <CaretRightIcon />
            </button>
          ))}
          {!results.length && <p>No matching pull requests</p>}
        </div>
      ) : (
        <Changes
          files={request.files}
          index={index}
          mark={(value) => record(done.map((row, i) => (i === current ? value : row)))}
          options={options}
          set={set}
          viewed={done[current]}
        />
      )}
    </div>
  );
}

function Changes({
  files,
  index,
  mark,
  options,
  set,
  viewed,
}: {
  files: (typeof requests)[number]['files'];
  index: number;
  mark: (value: Array<boolean>) => void;
  options: ReviewOptions;
  set: (index: number) => void;
  viewed: Array<boolean>;
}) {
  const [filter, setFilter] = useState('');
  const visible = files
    .map(({ name }, i) => ({ folder: folder(name), i, name }))
    .filter(({ folder, name }) =>
      (folder + '/' + name).toLowerCase().includes(filter.trim().toLowerCase()),
    );
  const file = files[index];
  const next = files
    .map((_, i) => (index + i + 1) % files.length)
    .find((i) => !viewed[i] && i !== index);
  const count = viewed.filter(Boolean).length;
  return (
    <>
      <div className="diffBody" data-tree={options.tree}>
        <div className="filetree">
          <SearchField
            icon
            label="Filter files"
            onChange={setFilter}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && visible.length) {
                set(visible[0].i);
              }
            }}
            value={filter}
          />
          {!visible.length && <p>No matching files</p>}
          {visible.map(({ folder, i, name }, position) => (
            <div key={name}>
              {folder !== visible[position - 1]?.folder && (
                <div className="folder">
                  <FolderSimpleIcon weight="duotone" />
                  {folder}
                </div>
              )}
              <button aria-pressed={index === i} onClick={() => set(i)} type="button">
                <span className="fileicon">{name.endsWith('tsx') ? 'TSX' : 'TS'}</span>
                {name}
                {viewed[i] && <CheckIcon weight="bold" />}
              </button>
            </div>
          ))}
          <div className="reviewTotals">
            <span>Changes</span>
            <span className="counts">
              <span>+{files.reduce((sum, file) => sum + file.a, 0)}</span> −
              {files.reduce((sum, file) => sum + file.d, 0)}
            </span>
          </div>
        </div>
        <div className="file">
          <div className="filebar">
            <b>
              {folder(file.name)}/{file.name}
            </b>
            <Select aria-label="Changed file" onChange={(s) => set(+s)} value={String(index)}>
              {files.map((f, i) => (
                <option key={i} value={i}>
                  {f.name}
                </option>
              ))}
            </Select>
            <span className="counts">
              <span>+{file.a}</span> −{file.d}
            </span>
            <div className="grow" />
            <Checkbox
              checked={viewed[index]}
              label="Viewed"
              onChange={(v) => mark(viewed.map((x, i) => (i === index ? v : x)))}
            />
          </div>
          <Patch lines={file.lines} options={options} />
        </div>
      </div>
      <div className="appFoot">
        <span>
          {count} of {files.length} viewed
        </span>
        <div className="grow" />
        {count === files.length ? (
          <Button
            icon={<ArrowsClockwiseIcon />}
            onClick={() => {
              mark(files.map(() => false));
              setFilter('');
              set(0);
            }}
          >
            Review again
          </Button>
        ) : (
          <Button
            disabled={next === undefined}
            icon={<ArrowRightIcon />}
            onClick={() => {
              if (next !== undefined) {
                if (!visible.some(({ i }) => i === next)) {
                  setFilter('');
                }
                set(next);
              }
            }}
          >
            Next unviewed
          </Button>
        )}
      </div>
    </>
  );
}

function Patch({ lines, options }: { lines: Array<string>; options: ReviewOptions }) {
  const { layout } = options;
  const rows: Array<Array<Cell | null>> = [];
  let before = 0,
    after = 0,
    block: null | { left: number; right: number } = null;
  for (const line of lines) {
    const del = line.startsWith('-'),
      add = line.startsWith('+');
    const cell = { line, new: del ? '' : ++after, old: add ? '' : ++before };
    if (!options.context && !add && !del) {
      block = null;
      continue;
    }
    if (layout === 'Inline') {
      rows.push([cell]);
      continue;
    }
    if (!add && !del) {
      block = null;
      rows.push([cell, cell]);
      continue;
    }
    if (!block) {
      block = { left: rows.length, right: rows.length };
    }
    const row: number = add ? block.right++ : block.left++;
    rows[row] ??= [null, null];
    rows[row][add ? 1 : 0] = cell;
  }
  return (
    <div
      className="code"
      data-numbers={options.numbers}
      data-split={layout === 'Split'}
      style={{
        fontFamily: options.font === 'Fira Code' ? 'var(--nkzw-mono)' : 'ui-monospace, monospace',
        fontSize: options.size,
      }}
    >
      {rows.map((row, r) => (
        <div className="patchRow" key={r}>
          {row.map((cell, k) => {
            if (!cell) {
              return <div className="skip" key={k} />;
            }
            const l = cell.line;
            const change = /^[+-]/.test(l);
            return (
              <div
                className={l.startsWith('+') ? 'added' : l.startsWith('-') ? 'removed' : ''}
                key={k}
              >
                <span>{k === 1 ? cell.new : cell.old}</span>
                {layout === 'Inline' && <span>{cell.new}</span>}
                <em>{change ? l[0] : ''}</em>
                <code>
                  {options.highlight ? (
                    <Code text={change ? l.slice(1) : l} />
                  ) : change ? (
                    l.slice(1)
                  ) : (
                    l
                  )}
                </code>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
