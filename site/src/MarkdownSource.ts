import { lazy } from 'react';

export const MarkdownSource = lazy(async () => ({
  default: (await import('@nkzw/design-editor/source')).MarkdownSource,
}));
