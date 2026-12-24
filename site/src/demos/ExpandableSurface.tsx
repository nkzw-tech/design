import { Button, Dialog } from '@nkzw/design';
import { ExpandableSurface } from '@nkzw/design/expandable-surface';
import { BookmarkSimpleIcon } from '@phosphor-icons/react/BookmarkSimple';
import { MagnifyingGlassPlusIcon } from '@phosphor-icons/react/MagnifyingGlassPlus';
import { useState } from 'react';
import { prints } from '../prints.js';

const items = [prints[1], prints[3], prints[2]];
export function Demo({
  backLabel,
  expanded,
  variant,
}: {
  backLabel: string;
  expanded: boolean;
  variant: 'folio' | 'panorama';
}) {
  const [saved, setSaved] = useState<Array<string>>([]);
  const [open, setOpen] = useState(false);
  return (
    <ExpandableSurface
      backLabel={backLabel}
      defaultIndex={expanded ? 1 : undefined}
      items={items}
      key={String(expanded)}
      renderIndicator={({ src }) =>
        saved.includes(src) ? <BookmarkSimpleIcon aria-label="Saved" weight="fill" /> : null
      }
      variant={variant}
    >
      {({ src, title }) => {
        const active = saved.includes(src);
        return (
          <div style={{ display: 'grid', gap: 12 }}>
            <strong
              style={{
                fontSize: 'clamp(24px,6cqw,36px)',
                letterSpacing: '-.05em',
                lineHeight: 1.1,
              }}
            >
              {title}
            </strong>
            <span style={{ fontSize: 14 }}>Archival print on cotton paper</span>
            <span style={{ color: 'var(--nkzw-muted)', fontSize: 13 }}>
              40 × 48 cm · Edition of 120
            </span>
            <div className="nkzw-row">
              <Button
                aria-pressed={active}
                icon={<BookmarkSimpleIcon weight={active ? 'fill' : 'regular'} />}
                onClick={() => setSaved(active ? saved.filter((s) => s !== src) : [...saved, src])}
              >
                Save
              </Button>
              <Button icon={<MagnifyingGlassPlusIcon />} onClick={() => setOpen(true)}>
                Actual size
              </Button>
            </div>
            <Dialog onOpenChange={setOpen} open={open} size="wide" title={title}>
              <div style={{ maxHeight: '68vh', overflow: 'auto' }}>
                <img
                  alt={title}
                  src={src}
                  style={{ display: 'block', margin: 'auto', maxWidth: 'none', width: 480 }}
                />
              </div>
            </Dialog>
          </div>
        );
      }}
    </ExpandableSurface>
  );
}
