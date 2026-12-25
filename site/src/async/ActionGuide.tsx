import { SegmentedControl } from '@nkzw/design';
import { CodeBlock } from '@nkzw/design/code-block';
import { CheckSquareIcon } from '@phosphor-icons/react/CheckSquare';
import { CloudArrowUpIcon } from '@phosphor-icons/react/CloudArrowUp';
import { FloppyDiskIcon } from '@phosphor-icons/react/FloppyDisk';
import { PaperPlaneTiltIcon } from '@phosphor-icons/react/PaperPlaneTilt';
import { PencilSimpleIcon } from '@phosphor-icons/react/PencilSimple';
import { useState } from 'react';
import { fateExamples } from '../fate.js';

const patterns = [
  {
    code: `const [draft, setDraft] = useState('');

<TextField
  aria-label="Project name"
  value={draft}
  onChange={event => {
    setDraft(event.currentTarget.value);
  }}
/>`,
    file: 'Draft.tsx',
    hint: 'Update the draft on every keystroke and wait until the user submits it to save.',
    icon: PencilSimpleIcon,
    label: 'Edit a draft',
    value: 'onChange',
  },
  {
    code: `<Button action={async () => {
  const result = await save(draft);
  setFailed(!result.ok);
}}>
  Save
</Button>

<span role="alert">
  {failed && 'Couldn’t save the project.'}
</span>`,
    file: 'Save.tsx',
    hint: 'Handle expected failures in the action so the user can retry without leaving the page.',
    icon: FloppyDiskIcon,
    label: 'Wait for a save',
    value: 'action',
  },
  {
    code: `const [result, submit] = useActionState(
  saveProject, null
);

<form action={submit}>
  <TextField name="project"
    aria-label="Project name" />
  <Button type="submit">Save</Button>
  <span role="alert">{result?.error}</span>
</form>`,
    file: 'Project.tsx',
    hint: 'Use a form action to submit several fields together and let the submit button track the pending state.',
    icon: PaperPlaneTiltIcon,
    label: 'Submit a form',
    value: 'useActionState',
  },
  {
    code: `const [result, increment, pending] =
  useFateAction(
    fate.actions.counter.increment, null
  );

<Button
  action={() => increment({})}
  aria-busy={pending}
  disabled={pending}
>
  Increment
</Button>`,
    file: 'Button.tsx',
    full: fateExamples.Button,
    hint: 'A fate action can finish after navigation, so pass its pending state to the button.',
    icon: CloudArrowUpIcon,
    label: 'Save in the background',
    value: 'useFateAction',
  },
  {
    code: `<Dialog title="Increase the count?"
  open={open}
  onOpenChange={setOpen}
  confirmLabel="Increment"
  action={async () => {
    const { counter } = fate.mutations;
    const result =
      await counter.increment();
    setFailed(!!result.error);
    return !result.error;
  }}
/>`,
    file: 'Dialog.tsx',
    full: fateExamples.Dialog,
    hint: 'Await the fate mutation and return false on failure to keep the dialog open for another try.',
    icon: CheckSquareIcon,
    label: 'Confirm before closing',
    value: 'fate.mutations',
  },
];

const choices = patterns.map(({ icon: Icon, label, value }) => ({
  label: (
    <>
      <Icon aria-hidden size={20} weight="duotone" />
      <span>{label}</span>
      <code>{value}</code>
    </>
  ),
  value,
}));

export function ActionGuide() {
  const [selected, select] = useState('useFateAction');
  const { code, file, full, hint } = patterns.find((item) => item.value === selected)!;
  return (
    <section
      aria-labelledby="actionTitle"
      className="asyncChapter actionGuide"
      id="choosing-an-action"
    >
      <div>
        <div>
          <h2 id="actionTitle">Choosing an action</h2>
          <p>
            React tracks the transition, Apollo shows progress and your app decides which changes to
            keep.
          </p>
        </div>
        <div className="asyncDemo">
          <SegmentedControl
            className="asyncSurface actionOptions"
            label="What should happen?"
            onChange={select}
            options={choices}
            value={selected}
            variant="accent"
          />
        </div>
      </div>
      <div className="actionSolution">
        <p aria-live="polite">{hint}</p>
        <CodeBlock
          files={
            full
              ? [
                  { code, name: file },
                  { code: full, name: 'Full example.tsx' },
                ]
              : [{ code, name: file }]
          }
          key={selected}
        />
      </div>
    </section>
  );
}
