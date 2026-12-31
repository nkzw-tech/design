---
name: docs
description: Build a static documentation site from Markdown with Apollo. Use for product guides, references and docs sections of a website.
---

Follow the [design defaults](../design/SKILL.md). Read the [writing guide](../design/writing.md) before drafting any page. Explicit requests take precedence.

## Choose where the docs live

- **The app already renders React pages.** Add the docs to its router. Adapt the [starter](assets/react)’s `docs.config.ts` and keep the Markdown where the app keeps its content. The page loader in `src/pages.ts` uses Vite’s `import.meta.glob`. With another bundler, use the app’s build tools to load Markdown as text. Copy the sidebar, outline and article from `src/` and use the app’s link component for page navigation. Bring over the docs styles from `src/docs.css` and leave global styles to the app.
- **Anything else.** Create the starter below. Its output is plain HTML that works at the root of a domain or under any path of an existing site.

The starter works without Void. Use Void when the user prefers it, the docs belong in an existing Void app or they need a server, for example for sign-in.

For a standalone static Void site, set `output: 'static'` in `void.config.ts`. Keep an existing app’s output mode. In a server-rendered Void app, export `prerender = true` from a public docs page’s `.server.ts` file to prerender it at deploy time. List dynamic paths with `getPrerenderPaths()`.

If readers must sign in, check access on the server before returning pages, search results or files. Keep restricted content out of client bundles, public assets and static exports. Verify that signed-out visitors cannot retrieve it.

## Create a site

Run the [project script](scripts/create.mjs) from this skill with a new path.

```sh
node /path/to/docs/scripts/create.mjs /path/to/my-docs
cd /path/to/my-docs
pnpm install
pnpm dev
```

The starter uses Vite+ and Apollo. It includes a sidebar, full-text search, an outline of each page, previous and next links, a 404 page, both appearances and a phone layout.

1. Set the title, description, GitHub link and public `url` in `docs.config.ts`. Ask for the address if you do not know it. The canonical links and `llms.txt` use it. Follow the user’s choice of path, or keep the docs at the root of their own domain. The path in `url` is the only place to set it.
2. Replace the sample pages in `docs/`. Every file starts with a `description` and one `#` title.
3. List each file in a chapter in `docs.config.ts`. The first one is the home page. Keep drafts outside `docs/`.

Run `pnpm build` to write `dist/`. Upload it to any static host, or copy it into the matching folder of the existing site’s build. Leave publishing to the user unless they ask for it.

## Write the pages

- Read the code before describing it. Run each command and try each step.
- Start with the page that gets a new reader to a first result. Put lookup material such as options and shortcuts in a last chapter.
- Give each page one task. Say what the reader gains before how it works, and leave out what the interface already explains.
- Link to `./page.md`, with `#heading` for a section. The build stops when the page does not exist. Check the headings yourself.
- Put images in `public/` and link to them from the root, as in `/settings.png`. Describe what the image shows.
- Use `> [!NOTE]` on its own line for something every reader needs. Text on the same line turns the note into a plain quote. Use `<details>` for a problem only some readers have.

## Verify before handoff

Preview the production build and follow the [demo checks](../design/SKILL.md#build-a-demo).

For a React app or the starter, open a page directly by its URL, a heading link and a missing page. Search with ⌘K or Ctrl+K for a word that appears only in the body of a page and open the result with Enter.

For the starter, serve `dist/` at the path in `url`. Open `llms.txt` and one of the Markdown files it lists. Read a page without JavaScript.

Give the user the local link and the list of pages.
