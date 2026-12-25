import {
  Avatar,
  Badge,
  Button,
  Card,
  CopyButton,
  DataGrid,
  Dialog,
  DropdownMenu,
  NumberInput,
  Pagination,
  Select,
  SegmentedControl,
  Shimmer,
  Slider,
  Tabs,
  TagInput,
  TextField,
  Typeahead,
} from '@nkzw/design';
import { DirectManipulation } from '@nkzw/design/direct-manipulation';
import { ElasticBudget } from '@nkzw/design/elastic-budget';
import { InteractiveEquation } from '@nkzw/design/interactive-equation';
import { SelectiveUndo } from '@nkzw/design/selective-undo';
import { SharedFraming } from '@nkzw/design/shared-framing';
import { Button as Plain } from '@nkzw/design/unstyled';
import { TypeaheadDataSource, TypeaheadDataSourceEntry } from '@nkzw/typeahead';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';

const action = () =>
  new Promise<void>((resolve) => Object.assign(window, { completeAction: resolve }));

const source = new TypeaheadDataSource<string>();
const items = ['Design', 'Web'].map((name) => new TypeaheadDataSourceEntry(name, name, name));
source.addEntries(items);

const tabs = [
  { content: 'First panel', label: 'First', value: 'first' },
  { content: 'Second panel', label: 'Second', value: 'second' },
];

function Confirmation() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open confirmation</Button>
      <Dialog
        action={() => {
          if (!retry) {
            setRetry(true);
            return false;
          }
          // A queued dispatch returns void and reports pending through its owner.
          setBusy(true);
          void action().then(() => setBusy(false));
        }}
        busy={busy}
        confirmLabel="Confirm"
        onOpenChange={setOpen}
        open={open}
        title="Confirmation"
      >
        {retry && 'Try again'}
      </Dialog>
    </>
  );
}

function Controls() {
  const [links, setLinks] = useState(false);
  const [rows, setRows] = useState(['Item']);
  const [tags, setTags] = useState<ReadonlyArray<string>>([]);
  const [offset, setOffset] = useState(0);
  const [calls, setCalls] = useState(0);
  const [result, setResult] = useState('');
  async function record(value: string) {
    setCalls((count) => count + 1);
    await action();
    setResult(value);
  }
  return (
    <>
      <Tabs action={action} items={tabs} label="Local tabs" />
      <Tabs action={action} items={tabs} label="Controlled tabs" value="first" />
      <TagInput
        action={async (next) => {
          await action();
          setTags(next);
        }}
        dataSource={source}
        emptySuggestions={items}
        label="Choose tags"
        tags={tags}
      />
      <SegmentedControl
        action={record}
        label="Range"
        options={[
          { label: 'Day', value: 'Day' },
          { label: 'Week', value: 'Week' },
        ]}
        value="Day"
      />
      <TextField action={record} aria-label="Name" />
      <Slider label="Offset" max={1} min={-1} onChange={setOffset} step={0.25} value={offset} />
      <Typeahead
        action={(entry) => record(entry.value)}
        dataSource={source}
        emptySuggestions={items}
        inputProps={{ 'aria-label': 'Find' }}
      />
      <CopyButton action={record} text="Example">
        Copy text
      </CopyButton>
      <Avatar action={() => record('profile')} actionLabel="Profile" name="Alex Chen" />
      <Badge action={() => record('filter')}>Filter</Badge>
      <Select action={record} aria-label="Sort" value="date">
        <option value="date">Date</option>
        <option value="name">Name</option>
      </Select>
      <DropdownMenu
        action={record}
        items={[{ label: 'Archive', value: 'archive' }]}
        label="Actions"
      />
      <Card action={() => record('card')} motion="subtle">
        Pin article
      </Card>
      <Button motion="playful">Try scale</Button>
      <InteractiveEquation
        action={(next) => record('Equation ' + next)}
        axis="Workers"
        index={0}
        labels={['1', '2', '3']}
        name="Time"
        values={[20, 12, 10]}
      />
      <DirectManipulation action={(n) => record('Position ' + n)} label="Position" value={0}>
        {(n) => <div style={{ height: 80 }}>{n}</div>}
      </DirectManipulation>
      <ElasticBudget
        action={(n) => record('Capacity ' + n[0])}
        items={[{ label: 'Read' }, { label: 'Write' }, { label: 'Wait' }]}
        label="Capacity"
        value={[20, 30, 50]}
      />
      <SharedFraming
        action={(n) => record('Frame ' + n.x)}
        aspectRatio={2}
        formats={[{ aspectRatio: 1, label: 'Square' }]}
        label="Area"
        value={{ x: 0.5, y: 0.5 }}
      >
        <div />
      </SharedFraming>
      <SelectiveUndo
        action={(ids) => record('Undo ' + ids.join())}
        edits={[{ id: 'crop', label: 'Crop', undoLabel: 'Undo crop' }]}
        label="Edit"
        value={[]}
      >
        {(ids) => <span>{ids.length ? 'Original' : 'Edited'}</span>}
      </SelectiveUndo>
      <DropdownMenu label="Links" onOpenChange={setLinks} open={links}>
        <DropdownMenu.Item disabled href="#blocked" onClick={() => setResult('blocked')}>
          Restricted
        </DropdownMenu.Item>
        <DropdownMenu.Item href="#allowed" onClick={() => setLinks(false)}>
          Available
        </DropdownMenu.Item>
      </DropdownMenu>
      <Button onClick={() => setRows([])}>Clear rows</Button>
      <DataGrid
        columns={[{ key: 'item', label: 'Items', value: (item) => item }]}
        getId={(item) => item}
        items={rows}
        label="Results"
      />
      <Confirmation />
      <Pagination action={action} page={2} pages={3} />
      <form action={action} className="nkzw-row" id="mixed">
        <TextField aria-label="Title" />
        <NumberInput aria-label="Count" size={3} />
        <Select aria-label="Unit" onChange={() => {}} value="day">
          <option value="day">Day</option>
        </Select>
        <Button type="submit">Submit</Button>
        <Button onClick={() => setResult('Cancelled')}>Cancel</Button>
      </form>
      <output id="result">{result}</output>
      <output id="calls">{calls}</output>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <>
    <Button action={action} fixedWidth={118} id="fixed" pendingLabel="Saving…">
      Save
    </Button>
    <Plain action={action} fixedWidth={118} id="plain" pendingLabel="Saving…">
      Save
    </Plain>
    <Button action={action} fixedWidth={86} id="small" pendingLabel="Saving all pending changes…">
      Save
    </Button>
    {/* @ts-expect-error A JavaScript caller could omit the required width. */}
    <Button action={action} id="unsafe" pendingLabel="Saving…">
      Save
    </Button>
    <Button action={action} fixedWidth={-1} id="invalid" pendingLabel="Saving…">
      Save
    </Button>
    <button type="button">Next</button>
    <Shimmer as="span">Plain text</Shimmer>
    <Shimmer>
      <span style={{ opacity: 0.9 }}>Custom content</span>
    </Shimmer>
    <Button action={action} id="shimmer-save" shimmer>
      Apply
    </Button>
    <div id="controls">
      <Controls />
    </div>
  </>,
);
