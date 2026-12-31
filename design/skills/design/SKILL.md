---
name: design
description: Build or refine apps, components and interfaces with @nkzw/design and the Apollo preset. Use for layout, styling, interaction design and visual review.
---

Start with the task someone needs to complete. Preserve the host app’s design choices and framework. Explicit requests take precedence over these defaults. Follow the [writing guide](writing.md) for interface copy, explanations and engineering estimates.

When Apollo is installed, start with `node_modules/@nkzw/design/docs/index.md`. Read only the relevant files under `docs/components/` for imports, working examples and props. Use `docs/guide.md` for integration and open `docs/library.html` to try the controls offline. Prefer the installed version over remembered APIs. Without a local copy, use the [component guide](https://design.nakazawa.tech/components).

## First adoption

For an existing app, inspect its theme and start with one representative screen. For a new app, use the requested starter and set the theme on the app root. Reuse preferences from the project, prompt or CLI. Ask once about any missing choices and offer the defaults together.

- Accent uses `data-nkzw-accent` with blue (default), purple, pink, red, orange, green or teal.
- Corners use `data-nkzw-shape` with `default` (Apollo squircle), `softer`, `tighter`, `rounded` or `rectangular` (square).
- Control size uses `data-density`. Omit it for the default or choose `compact`, `large` or `touch`.

Offer the [live preview](https://design.nakazawa.tech) or `pnpx @nkzw/design setup` for guided selection. For automation, pass `--project existing|new`, `--accent`, `--shape`, `--density` and `--json` to generate the same settings and prompt without questions. Setup prints guidance and leaves project files untouched.

Keep these choices in one place and skip onboarding for routine changes, mockups and reports.

## Choose the smallest useful layer

- In a React app, install `@nkzw/design` locally. Import controls from `@nkzw/design` and set `data-nkzw="auto"` on a common ancestor. Follow system appearance. Show a picker only when switching is a feature.
- For a custom design, use the unstyled exports from `@nkzw/design/unstyled` or import `@nkzw/design/tokens.css` alone. For plain HTML, bundle `@nkzw/design/apollo.css` and use the [markup guide](../report/references/html.md#use-the-shared-controls).
- Use `nkzw-` for design system classes, `data-nkzw-` for namespaced attributes and `--nkzw-` for CSS variables. Use Apollo components for both the surrounding UI and the examples inside it. Prefer the real interaction over a visual imitation. For missing complex interactions, prefer unstyled Base UI primitives. Avoid shadcn/ui and generators that copy controls into the app. Keep rich text optional with `@nkzw/design-editor`.
- Use [$report](../report/SKILL.md) for findings, [$mockup](../mockup/SKILL.md) for design choices and [$docs](../docs/SKILL.md) for documentation sites.
- When asked to create a presentation, start with `pnpx create-remdx <project-name>` and use `@nkzw/design/remdx` for Apollo styling.

## Compose the page

- For site navigation, use `Header` and `Footer` from `@nkzw/design/site` with a brand link and an optional `github` URL. The header centers links and the footer keeps them inline by default. Non-React sites can use `@nkzw/design/site.css`.
- Make the main action and reading order obvious. Group related elements with whitespace. Use `Box` for a bounded section, `Card` for an elevated item and `ProjectCard` for a project link. Keep content styling in the app.
- Use `Stack` and `VStack` from `@nkzw/stack` for flex layouts. Use `Grid` and `spacing` from `@nkzw/design/layout` for columns and gaps. Start with 4 px for a label and value, 8 for controls, 12 for stacks, 16 for grids, 24 for features and 32 or 48 between sections. Use `var(--nkzw-space-12)` and the other 4 px scale tokens in CSS. Reserve `--nkzw-space-icon` and `--nkzw-space-tight` for optical gaps.
- Omit decorative numbering and status dots.
- Use `NumberInput` for typed numbers and size it to the expected value. Set `decimal` for fractions and `signed` for negative values. For plain HTML, use a text input with the appropriate keyboard hint. Avoid native number spinners.
- Use `Note` for inline guidance. Omit the title for compact warnings. In Markdown, put `> [!TIP]` or `> [!CONTEXT]` on the first line of a quote for a blue tip or gray context.
- For multiline prose and feedback, use `<MarkdownEditor aria-label="Notes" toolbar={false} />` from `@nkzw/design-editor`. Use `MarkdownSource` from `@nkzw/design-editor/source` to edit literal Markdown. Avoid resize handles.
- Align a heading and its adjacent subtitle on the text baseline. Wrap the subtitle below on narrow screens.
- Render Markdown with `Markdown` from `@nkzw/design/markdown`. Use `headingOffset={1}` under a page title.
- Use `CodeBlock` from `@nkzw/design/code-block` for Fira Code and Licht/Dunkel highlighting.
- Inherit typography and colors. Use `--nkzw-accent` for text and focus, `--nkzw-accent-fill` for solid controls. Blue is the default. Set `data-nkzw-accent` on a section to change it. Keep light-mode buttons light, never black. Reserve success and danger for their meanings.
- Inherit the default curve. Use `--nkzw-radius` for controls, `--nkzw-panel-radius` for panels and `nkzw-round` for circles. `data-nkzw-shape` accepts `default`, `softer`, `tighter`, `rounded` or `rectangular`. Unsupported browsers get the smaller rounded radii.

## Link previews

For a public site, compose a 1200 × 630 PNG from its wordmark, type and artwork. Reuse it across pages with a distinct title, description and canonical URL for each. Include Open Graph metadata, image dimensions, alt text and `twitter:card=summary_large_image` in the initial HTML. Check the image at thumbnail size and verify the built page without JavaScript.

In Void, serve a static default from `public/og.png` and set the absolute public URLs in `defineHead`. Use `OgImageResponse` from `void/image` when the artwork or title changes per post or shared object.

## Build a demo

- Use the actual controls. Center fixed-size examples and anchor changing ones at the top. Reserve space for the largest state so typing, filtering and errors keep controls in place. Match frame sizes and caption gaps in comparisons. Stack mismatched examples.
- Keep preview interactions separate from prop editors and review decisions. Isolate any write from real accounts and production data.
- Check narrow and wide layouts, keyboard focus, touch, both appearances and reduced motion. Exercise long labels, empty results, pending, failure and retry. Inspect wrapping, spacing and page edges. Open standalone files offline.

## Choose an interaction

On phones, use a horizontal strip for an ordered sequence like an hourly forecast. Keep the next item partly visible and tap an item to update details below. Use a table for comparisons across several columns. For a strip, use a flex row with `overflow-x: auto; scroll-snap-type: x proximity; gap: var(--nkzw-space-8)` and children with `flex: none; scroll-snap-align: start`. Let the browser handle momentum and vertical scrolling.

Use `Carousel` for one slide at a time and `SwipeActions` for row shortcuts. Keep full swipes opt-in and reversible. Test both directions and make sure the page still scrolls vertically.

Pair `SearchField` with `useSearch(items, { getLabel, getKeywords })` for inline results. Bind `query` and `setQuery` to the field and render `results`. It ranks word prefixes like `Typeahead`, then includes substring matches unless `substringFallback: false`. Use `Typeahead` for a suggestion popup and `Search` for structured filters.

Use Apollo’s `BottomSheet` on the web, in reports and mockups, and when a panel must share the page’s live state or keep a map interactive. Inside a native host, prefer its sheet for self-contained tasks. For Gleam mini apps, follow the Gleam skill to choose a native picker, React and SwiftUI sheet, or standalone web route. Keep Apollo as the browser fallback. Treat dismissal as cancellation.

Start with the reader’s question. Prefer a number, table or simple chart when it answers the question directly. Add an interaction only when changing an input or inspecting the result teaches the reader something useful.

Use the [optional interaction guide](interactions.md) for scrubbing inputs, linked charts, interactive equations, animated numbers, image comparisons, layers and collections. Import only the modules the task needs. Keep labels and controls steady while values change.

For direct editing, consider `DirectManipulation` for a path or filmstrip, `SelectiveUndo` for independent changes, `SharedFraming` for synchronized crops and `ElasticBudget` for a fixed total.

## Make interactions predictable

- Associate labels, hints and errors with `Field` or `Fieldset`. Use `Switch` for immediate preferences and `Checkbox` for form choices. Put an accessible × inside search fields and retain focus after clearing.
- Use text in menus. Add Phosphor icons when they help distinguish actions or scan long lists. Import individual icons by path. Give icon-only actions accessible names.
- Pass async work to `action`, for example `<Button action={save}>Save</Button>`. Keep typing synchronous. Keep pending labels stable. Only use `pendingLabel` with a `fixedWidth` in pixels that fits both labels. Reserve room for errors and recovery. Use shimmer only while content is loading.
- With fate, await `fate.mutations` inside `action` when the control must wait for success. Return `false` from a dialog action to keep it open on a recoverable error. For work that can continue during navigation, `useFateAction` dispatch returns `void`. Bind its pending flag to `disabled` and `aria-busy` on a button or `busy` on a dialog. Use React’s `useActionState` with `fate.actions` when a form should wait before resetting.
- Use Apollo’s `--nkzw-duration-*` and `--nkzw-ease*` tokens inside `@media (prefers-reduced-motion: no-preference)`. Keep routine feedback at 80–180 ms (`instant`, `fast`, `normal`, `press`). Reserve longer motion for lift, playful scaling and larger entrances. Use springs for tactile feedback and make exits as fast as or faster than entrances.
- Animate specific properties, usually opacity, translation or scale. Avoid layout changes and never use `transition: all`. Keep typing, focus and direct manipulation immediate.
- Consider React’s `<ViewTransition>` when it clarifies a change. Respect reduced motion. For requested shaders, use Paper Shaders in the host app with a static fallback.
