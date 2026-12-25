import type { FeedbackTone } from '@nkzw/design';
import { Notice } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  message,
  retry,
  title,
  tone,
}: {
  message: string;
  retry: boolean;
  title: string;
  tone: FeedbackTone;
}) {
  const [saved, setSaved] = useState(false);
  return (
    <Notice
      action={
        retry && !saved
          ? async () => {
              await new Promise((resolve) => setTimeout(resolve, 600));
              setSaved(true);
            }
          : undefined
      }
      actionLabel={retry ? 'Retry' : undefined}
      reserve={{ messages: [message, 'Changes saved.'], titles: [title, 'Saved'] }}
      title={saved ? 'Saved' : title}
      tone={saved ? 'success' : tone}
    >
      {saved ? 'Changes saved.' : message}
    </Notice>
  );
}
