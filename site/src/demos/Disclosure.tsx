import { Disclosure } from '@nkzw/design';
import { useId } from 'react';
export function Demo({
  accordion,
  caret,
  defaultOpen,
  title,
}: {
  accordion: boolean;
  caret: 'start' | 'end';
  defaultOpen: boolean;
  title: string;
}) {
  const id = useId();
  const group = accordion ? id : undefined;
  return (
    <div className="nkzw-stack" data-nkzw-gap="4" style={{ width: '100%' }}>
      <Disclosure
        caret={caret}
        defaultOpen={defaultOpen}
        detail="2 people"
        key={String(defaultOpen)}
        name={group}
        title={title}
      >
        Hana Ito and Jun Park
      </Disclosure>
      {accordion && (
        <Disclosure caret={caret} name={group} title="Recent changes">
          Jun renamed the workspace to Studio.
        </Disclosure>
      )}
    </div>
  );
}
