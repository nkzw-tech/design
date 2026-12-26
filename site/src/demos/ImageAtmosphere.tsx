import { Button, Dialog } from '@nkzw/design';
import { ImageAtmosphere } from '@nkzw/design/image-atmosphere';
import { MagnifyingGlassPlusIcon } from '@phosphor-icons/react/MagnifyingGlassPlus';
import { useState } from 'react';
import { prints } from '../prints.js';

export function Demo({
  initialIndex = 1,
  swatches,
  variant,
}: {
  initialIndex?: number;
  swatches: boolean;
  variant: 'wash' | 'light';
}) {
  const [index, setIndex] = useState(initialIndex);
  const [blind, setBlind] = useState(false);
  const [open, setOpen] = useState(false);
  const { src, title } = prints[index];
  return (
    <ImageAtmosphere src={src} variant={variant}>
      {(colors) => (
        <div
          style={{
            alignContent: 'center',
            display: 'grid',
            gap: 32,
            justifyItems: 'center',
            minHeight: 396,
            padding: '24px 5%',
          }}
        >
          <div
            style={{
              alignItems: 'center',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 20,
              justifyContent: 'center',
              width: '100%',
            }}
          >
            <img
              alt={blind ? 'Landscape' : title}
              src={src}
              style={{
                aspectRatio: '5/6',
                borderRadius: 'var(--nkzw-radius)',
                boxShadow:
                  '0 16px 46px -10px color-mix(in srgb,var(--nkzw-ink-a,transparent) 76%,#10021366),0 8px 22px -5px #10011338',
                width: 'clamp(118px,34cqw,210px)',
              }}
            />
            <div
              style={{
                display: 'grid',
                gap: 12,
                justifyItems: 'center',
                width: 'clamp(144px,33cqw,218px)',
              }}
            >
              <strong style={{ fontSize: 'clamp(21px,4.8cqw,32px)', letterSpacing: '-.045em' }}>
                {blind ? 'Untitled' : title}
              </strong>
              {swatches && (
                <div aria-label="Sampled colors" style={{ display: 'flex', gap: 4, height: 24 }}>
                  {colors.map((color, i) => (
                    <span
                      key={i}
                      style={{ background: color, borderRadius: 'var(--nkzw-radius)', width: 32 }}
                      title={color}
                    />
                  ))}
                </div>
              )}
              <div className="nkzw-row">
                <Button aria-pressed={blind} onClick={() => setBlind(!blind)} style={{ width: 96 }}>
                  {blind ? 'Show titles' : 'Hide titles'}
                </Button>
                <Button
                  aria-label="Actual size"
                  icon={<MagnifyingGlassPlusIcon />}
                  iconOnly
                  onClick={() => setOpen(true)}
                />
              </div>
            </div>
          </div>
          <div
            aria-label="Choose a print"
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                const next =
                  (index + (event.key === 'ArrowRight' ? 1 : prints.length - 1)) % prints.length;
                setIndex(next);
                event.currentTarget.querySelectorAll('button')[next].focus();
              }
            }}
            role="group"
            style={{ display: 'flex', gap: 8, maxWidth: '100%' }}
          >
            {prints.map((p, i) => (
              <button
                aria-label={blind ? 'Print ' + (i + 1) : p.title}
                aria-pressed={i === index}
                key={p.title}
                onClick={() => setIndex(i)}
                style={{
                  background: 'none',
                  border: 'none',
                  borderRadius: 'var(--nkzw-radius)',
                  color: 'inherit',
                  cursor: 'pointer',
                  minWidth: 0,
                  outline: i === index ? '2px solid currentColor' : undefined,
                  outlineOffset: 2,
                  padding: 0,
                  translate: i === index ? '0 -5px' : undefined,
                  width: 'min(10cqw,48px)',
                }}
                type="button"
              >
                <img
                  alt=""
                  src={p.src}
                  style={{
                    aspectRatio: '5/6',
                    borderRadius: 'inherit',
                    display: 'block',
                    width: '100%',
                  }}
                />
              </button>
            ))}
          </div>
          <Dialog onOpenChange={setOpen} open={open} size="wide" title={blind ? 'Print' : title}>
            <div style={{ maxHeight: '68vh', overflow: 'auto' }}>
              <img
                alt={blind ? 'Landscape' : title}
                src={src}
                style={{ display: 'block', margin: 'auto', maxWidth: 'none', width: 480 }}
              />
            </div>
          </Dialog>
        </div>
      )}
    </ImageAtmosphere>
  );
}
