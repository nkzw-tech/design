import { Dialog } from '@nkzw/design';
import { ElasticBudget, allocateBudget } from '@nkzw/design/elastic-budget';
import { Scrubber } from '@nkzw/design/scrubber';
import { MagnifyingGlassPlusIcon } from '@phosphor-icons/react/MagnifyingGlassPlus';
import { useEffect, useState } from 'react';
import { formats, samples, type Sample } from '../jpeg.js';

type FileSample = Sample & { src: string };
const format = (n: number) => n + ' kB';
export function Demo({ disabled, variant }: { disabled: boolean; variant: 'sliders' | 'mix' }) {
  const [files, setFiles] = useState<Array<Array<FileSample>>>();
  const [inspect, view] = useState(-1);
  const [error, fail] = useState(false);
  const [value, update] = useState<ReadonlyArray<number>>([134, 133, 133]);
  useEffect(() => {
    let stale = false;
    const urls: Array<string> = [];
    void samples().then(
      (rows) => {
        if (!stale) {
          setFiles(
            rows.map((row) =>
              row.map((file) => {
                const src = URL.createObjectURL(file.blob);
                urls.push(src);
                return { ...file, src };
              }),
            ),
          );
        }
      },
      () => {
        if (!stale) {
          fail(true);
        }
      },
    );
    return () => {
      stale = true;
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);
  const total = value.reduce((a, b) => a + b, 0);
  const minimum = formats.map((_, i) =>
    files ? Math.ceil(Math.min(...files[i].map((f) => f.blob.size)) / 1000) : 0,
  );
  const base = minimum.reduce((a, b) => a + b, 0);
  const file = (i: number, amount: number) =>
    files?.[i].findLast((f) => f.blob.size <= amount * 1000);
  const used = value.reduce((sum, n, i) => sum + (file(i, n)?.blob.size ?? 0), 0);
  const items = formats.map(({ height, label, width }, i) => ({
    detail: (amount: number) => (
      <>
        <span>
          {width} × {height}
        </span>
        <span>Quality {file(i, amount)?.quality ?? '–'}</span>
      </>
    ),
    label,
    minimum: minimum[i],
    preview: (amount: number) => {
      const image = file(i, amount);
      return (
        <button
          aria-label={'Inspect ' + label}
          disabled={!image}
          onClick={() => view(i)}
          style={{
            background: 'var(--nkzw-subtle)',
            border: 0,
            borderRadius: 'var(--nkzw-radius)',
            cursor: 'zoom-in',
            display: 'block',
            height: variant === 'mix' ? 'clamp(68px,15cqw,104px)' : 'clamp(96px,24cqw,172px)',
            overflow: 'hidden',
            padding: 0,
            position: 'relative',
            width: '100%',
          }}
          type="button"
        >
          {image && (
            <img
              alt=""
              src={image.src}
              style={{ height: '100%', objectFit: 'cover', width: '100%' }}
            />
          )}
          <MagnifyingGlassPlusIcon
            size={26}
            style={{
              background: '#12163299',
              borderRadius: 'var(--nkzw-radius)',
              bottom: 8,
              color: 'white',
              padding: 4,
              position: 'absolute',
              right: 8,
            }}
          />
        </button>
      );
    },
  }));
  return (
    <div style={{ display: 'grid', gap: 16, width: '100%' }}>
      <ElasticBudget
        disabled={disabled || !files}
        format={format}
        items={items}
        label="JPEG budget"
        onChange={update}
        summary={
          <div
            style={{
              fontSize: 'clamp(14px,4cqw,20px)',
              fontVariantNumeric: 'tabular-nums',
              fontWeight: 570,
              letterSpacing: '-.04em',
            }}
          >
            {error
              ? 'JPEG encoding failed'
              : files
                ? (used / 1000).toFixed(1) + ' kB'
                : 'Encoding…'}{' '}
            of{' '}
            <Scrubber
              disabled={disabled || !files}
              label="Size limit"
              max={800}
              min={Math.max(200, base)}
              onChange={(next) =>
                update(
                  allocateBudget(
                    next - base,
                    value.map((n, i) => n - minimum[i]),
                  ).map((n, i) => n + minimum[i]),
                )
              }
              pixelsPerStep={3}
              step={10}
              unit=" kB"
              value={total}
              variant="underline"
            />
          </div>
        }
        value={value}
        variant={variant}
      />
      <Dialog
        onOpenChange={(open) => {
          if (!open) {
            view(-1);
          }
        }}
        open={inspect >= 0}
        size="wide"
        title={(formats[inspect]?.label ?? 'Image') + ' at actual size'}
      >
        {inspect >= 0 && (
          <div style={{ maxHeight: '62vh', overflow: 'auto' }}>
            <img
              alt={formats[inspect].label}
              src={file(inspect, value[inspect])?.src}
              style={{ display: 'block', maxWidth: 'none' }}
            />
          </div>
        )}
      </Dialog>
    </div>
  );
}
