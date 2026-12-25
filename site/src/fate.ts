// These examples run inside the FateClient from fate's client state guide.
export const fateExamples = {
  Button: `// Requires a FateClient with the counter.increment mutation.
import { Button } from '@nkzw/design';
import { useFateAction, useFateClient } from 'react-fate';

export function Increment() {
  const fate = useFateClient();
  const [result, increment, pending] = useFateAction(
    fate.actions.counter.increment,
    null,
  );

  // Dispatch returns void, so fate owns the pending state.
  return (
    <div className="nkzw-row">
      <Button
        action={() => increment({})}
        aria-busy={pending}
        disabled={pending}
      >
        Increment
      </Button>
      <span role="alert">
        {result?.error && 'Couldn’t save the count.'}
      </span>
    </div>
  );
}`,
  Dialog: `// Requires a FateClient with the counter.increment mutation.
import { Button, Dialog } from '@nkzw/design';
import { useState } from 'react';
import { useFateClient } from 'react-fate';

export function ConfirmIncrement() {
  const fate = useFateClient();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <>
      <Button onClick={() => {
        setFailed(false);
        setOpen(true);
      }}>
        Increment
      </Button>
      <Dialog
        action={async () => {
          const result = await fate.mutations.counter.increment();
          setFailed(!!result.error);
          // Keep the dialog open so the user can retry.
          return !result.error;
        }}
        confirmLabel="Increment"
        onOpenChange={setOpen}
        open={open}
        title="Increase the count?"
      >
        <span aria-live="polite">
          {failed ? 'Couldn’t save the count.' : 'Add one to the count.'}
        </span>
      </Dialog>
    </>
  );
}`,
};
