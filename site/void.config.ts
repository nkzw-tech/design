import { defineConfig } from 'void/config';

export default defineConfig({
  cloudflare: {
    compatibility_date: '2026-07-16',
    compatibility_flags: ['nodejs_compat'],
    name: 'nkzw-design',
    routes: [{ custom_domain: true, pattern: 'design.nakazawa.tech' }],
  },
  head: {
    htmlAttrs: { lang: 'en' },
    meta: [
      { charset: 'utf8' },
      { content: 'width=device-width, initial-scale=1', name: 'viewport' },
      {
        content: 'A design system for every app, interactive report and mockup.',
        name: 'description',
      },
    ],
  },
  inference: {
    appType: 'void',
    build: 'vp -C .. run build:site',
  },
});
