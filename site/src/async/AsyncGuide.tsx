import { CodeBlock } from '@nkzw/design/code-block';
import { useId } from 'react';
import { ActionGuide } from './ActionGuide.js';
import { Requests, Digest, Watched, Send, Email, Delivery, Sync } from './Controls.js';
import { Network, Simulation } from './Network.js';
import './guide.css';

const examples = [
  {
    code: `<Switch
  label="Review requests"
  checked={enabled}
  action={async (next) => {
    if (await save(next)) {
      setEnabled(next);
    }
  }}
/>`,
    Demo: Requests,
    hint: 'The switch moves immediately and rolls back if the save fails.',
    name: 'Switch',
    title: 'Optimistic updates',
  },
  {
    code: `<SegmentedControl
  label="Email digest"
  options={frequencies}
  value={frequency}
  action={async (next) => {
    if (await save(next)) {
      setFrequency(next);
    }
  }}
/>`,
    Demo: Digest,
    hint: 'React keeps the new frequency visible while the action runs.',
    name: 'SegmentedControl',
    title: 'Changing a selection',
  },
  {
    code: `<TagInput
  {...labels}
  label="Watched labels"
  value={watched}
  action={async (next) => {
    if (await save(next)) {
      setWatched(next);
    }
  }}
/>`,
    Demo: Watched,
    hint: 'Keep adding or removing labels while Apollo saves each list in order.',
    name: 'TagInput',
    title: 'Editing a list',
  },
  {
    code: `<Button
  action={async () => {
    if (await sendTest()) {
      setSent(n => n + 1);
    }
  }}
>
  Send test email
</Button>`,
    Demo: Send,
    hint: 'The button stays in place and ignores repeat clicks until the request finishes.',
    name: 'Button',
    title: 'Preventing duplicate sends',
  },
  {
    code: `const [result, submit] = useActionState(
  saveEmail, null
);

<form action={submit}>
  <TextField type="email" name="email"
    aria-label="Delivery address"
    defaultValue={email} required />
  <Button type="submit">Save</Button>
</form>`,
    Demo: Email,
    hint: 'Only the submit button follows the pending state of the form.',
    name: 'Form',
    title: 'Submitting a form',
  },
  {
    code: `<Dialog
  open={open}
  onOpenChange={setOpen}
  title="Pause emails?"
  confirmLabel="Pause"
  action={async () => {
    const ok = await pause();
    setFailed(!ok);
    return ok;
  }}
/>`,
    Demo: Delivery,
    hint: 'Return false on failure to keep the dialog open for another attempt.',
    name: 'Dialog',
    title: 'Confirming a change',
  },
  {
    code: `import { useAction } from
  '@nkzw/design/unstyled';

const { pending, run } = useAction<void>(sync);

<Button aria-busy={pending}
  disabled={pending}
  icon={<ArrowClockwiseIcon />}
  onClick={() => run()}>
  Sync inbox
</Button>`,
    Demo: Sync,
    hint: 'Use the same pending state and protection against repeat clicks in your own control.',
    name: 'useAction',
    title: 'Building a custom control',
  },
];

function Illustration() {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className="asyncWave"
      fill="none"
      preserveAspectRatio="none"
      viewBox="0 0 670 240"
    >
      <defs>
        <linearGradient id={id}>
          <stop stopColor="#00c6ff" stopOpacity="0" />
          <stop offset=".26" stopColor="#399bff" />
          <stop offset=".49" stopColor="#6659fc" />
          <stop offset=".76" stopColor="#c257f0" />
          <stop offset="1" stopColor="#f888ba" stopOpacity=".08" />
        </linearGradient>
      </defs>
      {Array.from({ length: 42 }, (_, i) => {
        const t = i / 41;
        return (
          <path
            d={`M-12 ${80 + t * 122} C170 ${25 + 230 * t} 190 ${258 - 315 * t} 331 ${140 - 52 * t} S540 ${-95 + 415 * t} 692 ${142 - 110 * t}`}
            key={i}
            stroke={'url(#' + id + ')'}
            strokeOpacity={0.38 + t * 0.5}
            strokeWidth=".95"
          />
        );
      })}
    </svg>
  );
}

export function AsyncGuide() {
  return (
    <main className="asyncContent">
      <div className="asyncIntro">
        <h1>Async React</h1>
        <p>See how Apollo handles slow requests and failed saves.</p>
        <Illustration />
      </div>
      <div className="asyncExamples">
        <Simulation>
          <div className="networkBar">
            <Network />
          </div>
          {examples.map(({ code, Demo, hint, name, title }) => (
            <section className="asyncChapter" id={name.toLowerCase()} key={name}>
              <div>
                <h2>{title}</h2>
                <p>{hint}</p>
                <Demo />
              </div>
              <CodeBlock code={code} name={name + '.tsx'} />
            </section>
          ))}
        </Simulation>
      </div>
      <ActionGuide />
    </main>
  );
}
