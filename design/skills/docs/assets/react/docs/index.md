---
description: Run the docs on your computer and publish them.
---

# Getting started

Everything on this site comes from the Markdown files in `docs/`. Edit one and the page updates as you save.

## Run the site

```sh
pnpm install
pnpm dev
```

## Add a page

1. Create a file in `docs/`, such as `docs/settings.md`.
2. Start it with a description and a title. See [Write a page](./writing.md#start-with-a-description) for an example.
3. Add `settings` to a chapter in `docs.config.ts`. This sets its place in the sidebar.

## Publish it

Set `url` in `docs.config.ts` to the address of your docs, then build them:

```sh
pnpm build
```

This writes one HTML file per page to `dist/`. Upload the folder to any static host.
