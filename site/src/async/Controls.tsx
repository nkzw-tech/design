import { Button, Dialog, SegmentedControl, Switch, TagInput, TextField } from '@nkzw/design';
import { useAction } from '@nkzw/design/unstyled';
import { ArrowClockwiseIcon } from '@phosphor-icons/react/ArrowClockwise';
import { BellIcon } from '@phosphor-icons/react/Bell';
import { CalendarBlankIcon } from '@phosphor-icons/react/CalendarBlank';
import { EnvelopeSimpleIcon } from '@phosphor-icons/react/EnvelopeSimple';
import { PaperPlaneTiltIcon } from '@phosphor-icons/react/PaperPlaneTilt';
import { PauseIcon } from '@phosphor-icons/react/Pause';
import { TagIcon } from '@phosphor-icons/react/Tag';
import { useState, useActionState, type ReactNode } from 'react';
import { data } from '../demos/Tags.js';
import { Network, Result, useRequest } from './Network.js';

const frequencies = ['Live', 'Daily', 'Weekly'].map((value) => ({ label: value, value }));
const labels = data(['Design', 'Web', 'Mobile', 'Testing', 'Docs', 'UI']);

function Preview({
  children,
  icon,
  label,
  result,
}: {
  children: ReactNode;
  icon: ReactNode;
  label?: string;
  result: ReactNode;
}) {
  return (
    <div className="asyncDemo">
      <div className="asyncSurface">
        <div className="asyncExample">
          <div className="asyncIcon">{icon}</div>
          <div className="asyncField">
            {label && <strong>{label}</strong>}
            {children}
          </div>
        </div>
        {result}
      </div>
    </div>
  );
}

export function Requests() {
  const { commit, request, value } = useRequest(false);
  return (
    <Preview
      icon={<BellIcon aria-hidden size={24} weight="duotone" />}
      result={
        <Result optimistic request={request}>
          {value ? 'On' : 'Off'}
        </Result>
      }
    >
      <Switch action={commit} checked={value} label="Review requests" />
    </Preview>
  );
}
export function Digest() {
  const { commit, request, value } = useRequest('Daily');
  return (
    <Preview
      icon={<CalendarBlankIcon aria-hidden size={24} weight="duotone" />}
      label="Email digest"
      result={
        <Result optimistic request={request}>
          {value}
        </Result>
      }
    >
      <SegmentedControl action={commit} label="Email digest" options={frequencies} value={value} />
    </Preview>
  );
}
export function Watched() {
  const { commit, request, value } = useRequest<ReadonlyArray<string>>(['Design', 'Web']);
  return (
    <Preview
      icon={<TagIcon aria-hidden size={24} weight="duotone" />}
      label="Watched labels"
      result={
        <Result optimistic request={request}>
          {value.join(', ') || 'None'}
        </Result>
      }
    >
      <TagInput
        {...labels}
        action={commit}
        label="Watched labels"
        placeholder="Add label"
        value={value}
      />
    </Preview>
  );
}
export function Send() {
  const { commit, request, value } = useRequest(0);
  return (
    <Preview
      icon={<PaperPlaneTiltIcon aria-hidden size={24} weight="duotone" />}
      label="Test notification"
      result={<Result request={request}>{value} sent</Result>}
    >
      <Button action={() => commit(value + 1)}>Send test email</Button>
    </Preview>
  );
}
export function Email() {
  const { request, save, value } = useRequest('alex@example.com');
  const [, submit] = useActionState(
    async (_: boolean | null, form: FormData) => save(String(form.get('email'))),
    null,
  );
  const [draft, setDraft] = useState(value);
  return (
    <Preview
      icon={<EnvelopeSimpleIcon aria-hidden size={24} weight="duotone" />}
      label="Delivery address"
      result={<Result request={request}>{value}</Result>}
    >
      <form action={submit} className="asyncEmail">
        <TextField
          aria-label="Delivery address"
          name="email"
          onChange={(e) => setDraft(e.target.value)}
          required
          type="email"
          value={draft}
        />
        <Button type="submit">Save</Button>
      </form>
    </Preview>
  );
}
export function Delivery() {
  const [open, setOpen] = useState(false);
  const { request, save, value } = useRequest(false);
  const [failed, setFailed] = useState(false);
  const label = value ? 'Resume' : 'Pause';
  return (
    <Preview
      icon={<PauseIcon aria-hidden size={24} weight="duotone" />}
      label="Email delivery"
      result={<Result request={request}>{value ? 'Paused' : 'Active'}</Result>}
    >
      <Button
        onClick={() => {
          setFailed(false);
          setOpen(true);
        }}
      >
        {label} emails
      </Button>
      <Dialog
        action={async () => {
          const ok = await save(!value);
          setFailed(!ok);
          return ok;
        }}
        confirmLabel={label}
        onOpenChange={setOpen}
        open={open}
        title={label + ' emails?'}
      >
        <div className="asyncDialog">
          <p role="status">
            {failed
              ? 'Couldn’t save your preference.'
              : value
                ? 'You’ll receive email notifications again.'
                : 'You can resume delivery at any time.'}
          </p>
          <Network compact />
        </div>
      </Dialog>
    </Preview>
  );
}
export function Sync() {
  const { commit, request, value } = useRequest(0);
  const { pending, run } = useAction<void>(() => commit(value + 1));
  return (
    <Preview
      icon={<ArrowClockwiseIcon aria-hidden size={24} weight="duotone" />}
      label="Inbox sync"
      result={
        <Result request={request}>
          {value} {value === 1 ? 'sync' : 'syncs'}
        </Result>
      }
    >
      <Button
        aria-busy={pending}
        disabled={pending}
        icon={<ArrowClockwiseIcon />}
        onClick={() => run()}
      >
        Sync inbox
      </Button>
    </Preview>
  );
}
