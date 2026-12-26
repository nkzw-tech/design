import { defineHead } from 'void';

const origin = 'https://design.nakazawa.tech';
const image = origin + '/og.png';
const alt = 'Apollo · A design system for every app, interactive report and mockup.';

export function siteHead(title: string, description: string, beforePaint?: string) {
  return defineHead((c) => ({
    meta: [
      { content: description, name: 'description' },
      { content: 'website', property: 'og:type' },
      { content: 'Apollo', property: 'og:site_name' },
      { content: title, property: 'og:title' },
      { content: description, property: 'og:description' },
      { content: origin + c.req.path, property: 'og:url' },
      { content: image, property: 'og:image' },
      { content: 'image/png', property: 'og:image:type' },
      { content: '1200', property: 'og:image:width' },
      { content: '630', property: 'og:image:height' },
      { content: alt, property: 'og:image:alt' },
      { content: 'summary_large_image', name: 'twitter:card' },
      { content: image, name: 'twitter:image' },
      { content: alt, name: 'twitter:image:alt' },
    ],
    script: beforePaint ? [{ innerHTML: beforePaint }] : undefined,
    title,
  }));
}
