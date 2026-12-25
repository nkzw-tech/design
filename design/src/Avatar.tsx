import { type HTMLAttributeReferrerPolicy, useState } from 'react';
import { Button } from './Button.js';
import type { ControlSize } from './props.js';
import type { Action } from './useAction.js';
const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

const getNameParts = (name: string) => {
  const parts = [];
  for (const part of name.normalize('NFC').trim().split(/\s+/)) {
    let normalizedPart = '';
    for (const character of part) {
      if (/[\p{L}\p{M}\p{N}]/u.test(character)) {
        normalizedPart += character;
      }
    }
    if (/[\p{L}\p{N}]/u.test(normalizedPart)) {
      parts.push(normalizedPart);
    }
  }
  return parts;
};

const getGraphemes = (value: string) =>
  [...graphemeSegmenter.segment(value)].map(({ segment }) => segment);

const getInitial = (part: string) => getGraphemes(part.toLocaleUpperCase())[0] ?? '';

const getAvatarInitials = (name: string) => {
  const parts = getNameParts(name);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return getGraphemes(parts[0].toLocaleUpperCase()).slice(0, 2).join('');
  }
  return `${getInitial(parts[0])}${getInitial(parts.at(-1) ?? '')}` || '?';
};

export type AvatarProps = {
  action?: Action;
  actionLabel?: string;
  className?: string;
  decorative?: boolean;
  name: string;
  referrerPolicy?: HTMLAttributeReferrerPolicy;
  size?: ControlSize;
  url?: string;
};

export function Avatar({
  action,
  actionLabel,
  className,
  decorative,
  name,
  referrerPolicy,
  size = 'medium',
  url,
}: AvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (action) {
    return (
      <Button
        action={action}
        aria-label={actionLabel ?? name}
        className={className}
        data-size={size}
      >
        {url && failedUrl !== url ? (
          <img
            alt=""
            draggable={false}
            onError={() => setFailedUrl(url)}
            referrerPolicy={referrerPolicy}
            src={url}
          />
        ) : (
          getAvatarInitials(name)
        )}
      </Button>
    );
  }
  return url && failedUrl !== url ? (
    <img
      alt={decorative ? '' : name}
      className={className}
      data-size={size}
      draggable={false}
      onError={() => setFailedUrl(url)}
      referrerPolicy={referrerPolicy}
      src={url}
    />
  ) : (
    <span
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : name}
      className={className}
      data-fallback=""
      data-size={size}
      role="img"
    >
      {getAvatarInitials(name)}
    </span>
  );
}
