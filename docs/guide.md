# Using Apollo

[Try Apollo](https://design.nakazawa.tech/) · [Explore the components](https://design.nakazawa.tech/components) · [Installation](../README.md#get-started)

## Configure Apollo

Open [design.nakazawa.tech](https://design.nakazawa.tech) to preview your accent, corners and control size across the homepage and [component guide](https://design.nakazawa.tech/components). Copy the agent prompt or the exact setup command.

```sh
pnpx @nkzw/design setup
pnpx @nkzw/design setup --project new --accent purple --shape rounded --density large --yes
```

Setup prints installation instructions, JSX and an agent prompt without changing files. It defaults to an existing app and asks only for missing design choices in an interactive terminal. Pass `--yes` to use defaults or `--json` to get attributes, the command and the prompt without questions.

## Install the agent skills

Run one command to install or update all four skills for your detected agents.

```sh
pnpx @nkzw/design install
```

- [`$design`](../design/skills/design/SKILL.md) builds apps with Apollo and defines the shared visual and interaction defaults.
- [`$docs`](../design/skills/docs/SKILL.md) builds a static docs site from Markdown.
- [`$report`](../design/skills/report/SKILL.md) turns findings into offline HTML or a live report.
- [`$mockup`](../design/skills/mockup/SKILL.md) compares interactive alternatives and records decisions.

All four skills share a [writing guide](../design/skills/design/writing.md) for interface copy, examples and engineering estimates.

Use `pnpx @nkzw/design install --agent codex` to target one agent. Supported names are `codex`, `claude`, `pi`, `opencode` and `agy`. Restart the agent to pick up new skills.

The installer copies just the skills into each agent’s skills directory. They survive package cache cleanup. It skips an agent if a name conflicts or you edited a managed skill. Run `pnpx @nkzw/design uninstall` to remove unchanged copies. Both commands also work with `npx`.

## Browse the component library

In the [component guide](https://design.nakazawa.tech/components), search for a component or select a preview card. Try the examples at the top independently of the props editor below. Use the header to change appearance, accent, control size and corners.

Change **Props** beside the live preview and scroll to **Code** to copy a complete TSX example with your current choices. Examples focus on the component in use and simplify surrounding content such as sample profiles. **API** explains the main props, defaults and action behavior. The code example uses the TSX grammar from `@pierre/highlights` with Fira Code and both Apollo themes.

Open **Layout → Text styles** to preview your own copy and inspect the font, size, line height and weight of each style. Copy the selector for a page title (`.nkzw-title`), section heading (`.nkzw-heading`), paragraph (`.nkzw-body`), label (`.nkzw-label`), hint (`.nkzw-hint`) or code sample (`.nkzw-mono`). Choose the HTML element for its meaning independently of the style.

Type in **Find a component** to filter the sidebar by component or section. Press Enter to open the first match or Escape to clear the filter. The command palette example handles **⌘ K** and **Ctrl K** only while you’re viewing it.

## Use Apollo

Import from `@nkzw/design` to load the theme. Place `data-nkzw="auto"` on an ancestor to follow the system appearance. Use `light` or `dark` to pin a section.

```tsx
import { Button } from '@nkzw/design';

export function Save({ save }: { save: () => Promise<void> }) {
  return (
    <main data-nkzw="auto">
      <Button action={save} variant="primary">
        Save
      </Button>
    </main>
  );
}
```

Pass an element to `icon` to place it before the label, or add `iconPosition="end"` for a trailing icon. Set `iconOnly` to show a square button with the string label as its accessible name. You can also supply an explicit `aria-label`.

```tsx
<Button icon={<SaveIcon />}>Save changes</Button>
<Button icon={<ArrowRightIcon />} iconPosition="end">Next</Button>
<Button icon={<GearIcon />} iconOnly>Settings</Button>
```

`Button` and `CopyButton` share a 16 px icon and a 6 px gap at default and compact sizes. Large and touch sizes use 18 and 20 px icons respectively with an 8 px gap. The padding is 8 px beside the icon and 12 px beside the text. Adjust `--nkzw-button-icon` and `--nkzw-button-gap` on a theme root to change the defaults.

The button disables itself and keeps its label while the action runs. If a pending label is essential, pass a fixed width in pixels that fits both strings, for example `<Button action={save} fixedWidth={112} pendingLabel="Saving…">Save</Button>`. If the labels do not fit, the original label stays visible. Check both states at each supported text size and locale. The button and its neighbors must stay in place. Use `tone="success"` or `tone="danger"` for actions with a specific outcome. `CopyButton` handles clipboard access and offers manual selection on failure.

## Save a selection

For `Tabs`, supply either `onChange` or `action`. Other tabs stay disabled during an action. Without a controlled `value`, the selection is optimistic until the action succeeds and the component commits it. With `value`, update the parent state to commit a change.

Apollo runs actions in a React transition. Return the promise so React can track the work. Most controls guard repeat activation during their own request. The host owns persistence, cancellation and errors. A button action receives no argument and a selection action receives the next value. Use a native form action when the callback needs `FormData`.

`Switch`, `Checkbox`, `Select`, `AdaptiveSelect`, `SegmentedControl` and `TagInput` use `useOptimistic` while the action is pending. Use the synchronous change prop instead for immediate edits. When a state update after an `await` should itself be a transition, wrap that update in `startTransition`.

In this example, clicking Week selects it immediately. The parent commits Week when the request succeeds. If the parent keeps the previous value, React restores that selection when the action finishes.

```tsx
import { SegmentedControl } from '@nkzw/design';
import { useState } from 'react';

export function Range({ save }: { save: (range: string) => Promise<boolean> }) {
  const [range, setRange] = useState('day');
  return (
    <SegmentedControl
      action={async (next) => {
        if (await save(next)) {
          setRange(next);
        }
      }}
      label="Range"
      options={[
        { label: 'Day', value: 'day' },
        { label: 'Week', value: 'week' },
      ]}
      value={range}
    />
  );
}
```

- `SegmentedControl` receives the next value. `TagInput` receives the full next array on addition and removal. Use `value` and `onChange` for synchronous edits.
- `NumberInput` uses a text field with a numeric keyboard hint and digit validation. Set `decimal` to accept a point or comma, or `signed` to allow a minus sign and use a full keyboard. Keep the value as text during edits. The `size` prop reserves space in characters without limiting what can be entered. `Slider` sizes its number field from the range and step and snaps edits on Enter or blur.
- `TextField` sends the edited string on Enter or blur. Use `onChange` for immediate typing and controlled values. A handled Enter skips form submission.
- `Typeahead` passes the selected entry. The standalone `@nkzw/typeahead` still handles search, keyboard navigation and the synchronous `onSelect` return value.
- `CopyButton` passes the text to a custom copy action when supplied. The default uses the clipboard. A failed copy offers manual selection.
- `Button`, `Avatar` and `Badge` call the action without arguments. Avatars and badges become native buttons only when given an action. Use `actionLabel` to name an avatar action.

Handle expected failures in the action and show a useful recovery path. Unhandled action errors reach the nearest React error boundary.

## Use Apollo with fate

The [Button](https://design.nakazawa.tech/components#button) and [Dialog](https://design.nakazawa.tech/components#dialog) examples each have a `fate.tsx` tab. Both use the `counter.increment` mutation from [fate’s client state guide](https://fate.technology/guide/client-state) inside a `FateClient` provider.

For a save that can continue while the user navigates, use `useFateAction`. Its dispatch function queues the work and returns `void`. Pass the hook’s pending flag to Apollo so the button stays disabled and announces its busy state.

```tsx
import { Button } from '@nkzw/design';
import { useFateAction, useFateClient } from 'react-fate';

function Increment() {
  const fate = useFateClient();
  const [result, increment, pending] = useFateAction(fate.actions.counter.increment, null);

  return (
    <div className="nkzw-row">
      <Button action={() => increment({})} aria-busy={pending} disabled={pending}>
        Increment
      </Button>
      <span role="alert">{result?.error && 'Couldn’t save the count.'}</span>
    </div>
  );
}
```

If the control must wait for the result, await `fate.mutations` inside its action. A dialog can then decide whether to close. In this example, returning `false` keeps the dialog open so the user can retry.

```tsx
<Dialog
  action={async () => {
    const result = await fate.mutations.counter.increment();
    setFailed(!!result.error);
    return !result.error;
  }}
  confirmLabel="Increment"
  onOpenChange={setOpen}
  open={open}
  title="Increase the count?"
>
  <span aria-live="polite">{failed ? 'Couldn’t save the count.' : 'Add one to the count.'}</span>
</Dialog>
```

For a native form that should wait for the response before resetting, use React’s `useActionState` with `fate.actions`. A `<Button type="submit">` follows the form’s pending state. A regular button stays available for other actions such as Cancel. Use an error boundary for unexpected failures.

## Customize an app

Import `Avatar`, `Button`, `NumberInput`, `SegmentedControl`, `Select`, `Switch`, `TagInput` or `TextField` from `@nkzw/design/unstyled` for behavior without CSS. On `Select`, pass `rootClassName` to style the wrapper and `className` to style the native element. The Apollo entry adds styling, `Badge`, `CopyButton`, `StableLabel` and `Typeahead`. The segmented control uses native radios. The avatar falls back to initials when an image fails.

For a custom control, import `useAction` or `useCopiedState` from `@nkzw/design/unstyled` to avoid loading styles. Call `useAction(action)` to get `{ pending, run }`. Call `run(value)` to start a React transition. Disable the control while `pending` is true and keep its label stable.

For HTML, import `@nkzw/design/apollo.css` in your bundler. Use `nkzw-button`, `nkzw-input` and `nkzw-badge` on ordinary elements. See the [markup reference](../design/skills/report/references/html.md#use-the-shared-controls).

### Use the variables on their own

Import `@nkzw/design/tokens.css` when an app already has its own components. It defines CSS custom properties in `@layer nkzw`. Your app controls the color scheme, font loading, page styling and layout. Apollo and standalone reports already include these variables.

```css
@import '@nkzw/design/tokens.css';

:root {
  color-scheme: light dark;
}

.preview {
  padding: var(--nkzw-space-16);
  color: var(--nkzw-text);
  background: var(--nkzw-surface);
  border: 1px solid var(--nkzw-border);
  border-radius: var(--nkzw-panel-radius);
  corner-shape: var(--nkzw-shape);
  box-shadow: var(--nkzw-shadow-panel);
}
```

The color variables use native `light-dark()` and follow the element’s `color-scheme`. Set `data-nkzw-accent` or `data-nkzw-shape` on a section to change its palette or corners. Override individual variables in your own CSS.

Use `--nkzw-shadow-popup` for floating menus and `--nkzw-ease-spring` for playful scaling. Keep motion inside `@media (prefers-reduced-motion: no-preference)`. The `--nkzw-font` and `--nkzw-mono` stacks use available fonts.

For layout classes alone, import `@nkzw/design/layout.css`. It shares the spacing scale with the token stylesheet and leaves the rest of the theme to your app.

### Accent colors

Apollo defaults to blue. Set `data-nkzw-accent` on the theme root or a section to choose blue, purple, pink, red, orange, green or teal. The same attribute works in HTML and JSX. Import `accents` and the `Accent` type from `@nkzw/design` for a typed list.

```html
<main data-nkzw="auto" data-nkzw-accent="purple">
  <label class="nkzw-checkbox"><input type="checkbox" checked /> Email updates</label>
  <section data-nkzw-accent="green">
    <a href="/notifications">Manage notifications</a>
  </section>
</main>
```

The accent follows the nearest light or dark appearance. It colors checkboxes, switches, sliders, links, focus rings, selections and the dark primary button tint. Successful actions stay green and errors stay red. For a standalone report, pass `accent: 'purple'` to `renderReport` or `renderDocument`. For a ReMDX deck, set the attribute on `<html>`.

Apollo’s Vivid palette uses `--nkzw-accent` for text, selected navigation and focus rings. Use `--nkzw-accent-fill` for solid controls such as checked boxes, switches and slider tracks. Keep text on `--nkzw-accent` because the fill can have lower contrast.

Text selection uses the same tint across prose, fields, code blocks and both Markdown editors. Apollo blends 36% of the local accent fill into the surface and keeps the normal text color. Override `--nkzw-selection` and `--nkzw-selection-text` together to customize the highlight without changing selected rows or navigation.

A custom light and dark pair applies to both roles. To tune control fills separately, add `--nkzw-accent-fill-light` and `--nkzw-accent-fill-dark` on the same theme root.

```css
.catalog[data-nkzw] {
  --nkzw-accent-light: #216747;
  --nkzw-accent-dark: #98dab8;
  --nkzw-accent-fill-light: #168457;
  --nkzw-accent-fill-dark: #76cf9e;
}
```

Check text against its background at 4.5:1 or higher, including selected navigation. Keep at least 3:1 between the checkbox fill and its checkmark (`--nkzw-surface`).

### Size and corners

Set `data-density` on the theme root to change the base control height. Buttons, selects, single-line fields and typeaheads share that minimum height. Set `--nkzw-field-height` on a section to give its inputs more room. Multiline and wrapping controls grow with their content.

| Size    | `data-density`     | Height |
| ------- | ------------------ | ------ |
| Compact | `compact`          | 30 px  |
| Default | Omit the attribute | 32 px  |
| Large   | `large`            | 40 px  |
| Touch   | `touch`            | 44 px  |

For a touch-first interface, set `data-density="touch"` on the theme root. Apollo keeps the chosen density when you switch input devices. On touchscreens, buttons and segmented controls dim during a press and use `touch-action: manipulation` to keep taps responsive while allowing scrolling and pinch zoom. Ordinary links and editable text keep their browser behavior.

Set `data-nkzw-shape` on `<html>` for the whole app or on a section to change just that section. The setting carries through nested themes. For example, an app can start with conventional rounded corners and use the default curve for one panel.

```html
<html data-nkzw="auto" data-nkzw-shape="rounded">
  <body>
    <button class="nkzw-button">Save</button>
    <section class="nkzw-panel" data-nkzw-shape="default">Preview</section>
  </body>
</html>
```

| Shape            | `data-nkzw-shape` | Corners                                                  |
| ---------------- | ----------------- | -------------------------------------------------------- |
| Squircle         | `default`         | `superellipse(1.74)`                                     |
| Softer squircle  | `softer`          | `superellipse(1.3)`                                      |
| Tighter squircle | `tighter`         | `superellipse(2.4)`                                      |
| Rounded          | `rounded`         | Ordinary rounded corners at one third of the full radius |
| Rectangular      | `rectangular`     | Square corners                                           |

Browsers without `corner-shape: superellipse(1.74)` use `rounded` for all three curves. A 36 px radius becomes 12 px. Rectangular corners stay square. Use `nkzw-round` for true circles, which keep their shape in every mode.

A `Switch` uses the surrounding shape for its track and thumb. Pass `shape="rounded"` for a pill switch or `shape="default"` for an Apollo squircle inside a rounded section.

For a custom curve, set `--nkzw-shape` to any supported CSS `corner-shape` value. Set the base radii before scaling so the browser fallback still applies.

```css
:root {
  --nkzw-shape: superellipse(1.9);
  --nkzw-base-radius: 18px;
  --nkzw-base-panel-radius: 36px;
}
```

Use `var(--nkzw-radius)` for controls and `var(--nkzw-panel-radius)` for surfaces. For a custom size, use `calc(24px * var(--nkzw-radius-scale))` to follow the current mode.

Import `shapes` and the `Shape` type from `@nkzw/design` for a settings control. For standalone HTML, pass `shape: 'rounded'` or another preset to `renderDocument` or `renderReport`.

## Grid and spacing

Start with the default gap for the relationship between items. Use a larger gap to mark the start of a new group. In CSS, use `gap: var(--nkzw-space-12)` for a stack so a theme override reaches every component. Reserve `--nkzw-space-icon` (6 px) for an icon beside text and `--nkzw-space-tight` (2 px) for optical separation inside controls.

| Use                        | Gap   | React value        |
| -------------------------- | ----- | ------------------ |
| Label and value            | 4 px  | `spacing.label`    |
| Controls in a row          | 8 px  | `spacing.controls` |
| Related content in a stack | 12 px | `spacing.stack`    |
| Grid or card grid          | 16 px | `spacing.grid`     |
| Feature cards              | 24 px | `spacing.features` |
| Sections                   | 32 px | `spacing.section`  |
| Major page sections        | 48 px | `spacing.page`     |

`Grid` and `CardGrid` accept a typed `gap` from 0 through 48 in steps of 4. The `spacing` values are numbers, so they also work with `@nkzw/stack`. Use `gaps` for the full scale and `Gap` for the type. Keep custom spacing in local CSS when an optical adjustment or a specific layout requires it.

```tsx
import { Grid, Page, spacing } from '@nkzw/design/layout';
import type { ReactNode } from 'react';

export function Features({ children }: { children: ReactNode }) {
  return (
    <Page>
      <Grid columns={4} gap={spacing.features}>
        {children}
      </Grid>
    </Page>
  );
}
```

For flex layouts, install `@nkzw/stack` separately. Use `Stack` for controls and content that wraps at its natural width. Use `VStack` for a vertical group. A boolean `gap` uses Stack’s default of 8 px in both directions, so pass `spacing.stack` for a 12 px vertical gap. The library imports both controls directly from that package.

```tsx
import { Grid, spacing } from '@nkzw/design/layout';
import Stack, { VStack } from '@nkzw/stack';

function Projects({ actions, cards }) {
  return (
    <VStack gap={spacing.stack}>
      <Stack alignCenter gap={spacing.controls} wrap>
        {actions}
      </Stack>
      <Grid>{cards}</Grid>
    </VStack>
  );
}
```

`Grid` fits as many 240 px columns as the container allows. Set `--nkzw-grid-min` to change the minimum. `CardGrid` uses 185 px for compact tiles. For a predictable arrangement, pass `columns` to either grid. Four columns become two below 960 px and one below 480 px. Three columns become one below 720 px. Two columns become one below 480 px. These thresholds use the grid’s own width, including inside a sidebar.

`Page` centers content and uses 16, 24 or 32 px side gutters as the viewport grows. Choose `width="reading"` (672 px), `"standard"` (896 px) or `"wide"` (1120 px, default). A report keeps its 800 px reading limit.

Apollo includes the same exports. For an existing site, import `@nkzw/design/layout.css` alone to keep the site’s colors and typography. Standalone reports already include these styles.

```html
<main class="nkzw-page nkzw-stack" data-nkzw-width="standard" data-nkzw-gap="32">
  <section class="nkzw-grid" data-nkzw-columns="2">
    <article>…</article>
    <article>…</article>
  </section>
</main>
```

Use `.nkzw-row` for wrapping controls, `.nkzw-stack` for vertical groups and `.nkzw-grid` for columns. `data-nkzw-gap` accepts the same scale. For custom layouts, use tokens such as `gap: var(--nkzw-space-16)`.

## Site navigation

Import `Header` and `Footer` from `@nkzw/design/site` for shared gutters, navigation and GitHub links. Your app supplies the brand, destinations and optional controls. Use `PageHeader` for a title inside a page.

```tsx
import { Footer, Header } from '@nkzw/design/site';

const brand = <a href="/">Studio</a>;
const github = 'https://github.com/nkzw-tech';

export function Site() {
  return (
    <>
      <Header brand={brand} github={github}>
        <a href="/projects">Projects</a>
        <a href="/about">About</a>
      </Header>
      <main>…</main>
      <Footer brand={brand} github={github}>
        <a href="/contact">Contact</a>
      </Footer>
    </>
  );
}
```

The default header centers navigation between the brand and the actions. Set `align="start"` to group links with the brand or `align="end"` to group them with the actions. The footer defaults to `layout="inline"` and also supports `"center"` and `"columns"`.

Header links move into a menu below 640px of available width. Keep persistent controls in `actions`. Translate `menuLabel` and `navigationLabel` with the rest of the site. The footer accepts a second group in `secondary` and an attribution in `credit`. Both components use a maximum width of 1120px, configurable with `--nkzw-site-width`.

For non-React sites, import `@nkzw/design/site.css` and use the same class names in your templates. The host handles the mobile menu button’s `aria-expanded` state, dismissal and focus. The GitHub link only needs `<a class="nkzw-site-github" href="…" aria-label="GitHub"></a>`.

## Boxes, cards and motion

Use `Box` to group a section on Apollo’s plain panel surface. It renders a `div` by default and accepts `as="section"`, `"article"` or `"aside"`. In HTML, use `class="nkzw-panel"`.

Use `Card` when an item should stand out. It provides padding, corners and a shadow. The app controls the layout and typography inside. Use `href` for an anchor or `action` for a button that supports async work. Without either prop the card renders a `div`.

```tsx
import { Box, Card, CardGrid, ProjectCard } from '@nkzw/design';

export function Library() {
  return (
    <Box as="section">
      <h2>Color tools and guides</h2>
      <CardGrid>
        <Card className="guide" href="/guides/colors" motion="playful">
          <strong>Choosing colors for dark mode</strong>
          <time dateTime="2026-04">April 2026</time>
        </Card>
        <ProjectCard title="Palette" href="/palette">
          Compare colors across light and dark surfaces.
        </ProjectCard>
      </CardGrid>
    </Box>
  );
}
```

`ProjectCard` adds a linked title, a description, an optional `icon` and a softer shadow. The title defaults to `h2`. Use `titleAs="h3"` inside a section with its own `h2`. Set `accent` to a CSS color for the title. To use a router, pass `renderLink={({ children, href }) => <Link href={href} prefetch>{children}</Link>}`.

Both cards accept `surface="solid"` (default) or `surface="glass"`. Adjust `--nkzw-card-width` and `--nkzw-card-gap` on a grid or `--nkzw-card-padding` on a card.

Import `Card`, `CardGrid` and `ProjectCard` from `@nkzw/design/cards` to use them independently of Apollo. Their scoped CSS follows the system appearance by default.

| Motion    | Hover   | Press            | Suggested use             |
| --------- | ------- | ---------------- | ------------------------- |
| `none`    | Still   | Still            | Default for `Card`        |
| `subtle`  | 103%    | 97%              | Large previews            |
| `playful` | 105%    | 95%              | Small tiles               |
| `lift`    | Up 3 px | Resting position | Default for `ProjectCard` |

Set `motion` on either card or an Apollo button. Reduced motion skips these effects. In HTML, import `@nkzw/design/cards.css` and add `data-nkzw-motion="subtle"` to an interactive element.

### Motion tokens

Apollo and `@nkzw/design/tokens.css` expose the same motion tokens. Override them on `:root` or a themed subtree. In the component library, open **Layout → Motion** to compare timings, slow down interactions or preview reduced motion.

| Duration token            | Default | Use                                   |
| ------------------------- | ------- | ------------------------------------- |
| `--nkzw-duration-instant` | 80 ms   | Quick fades and popover exits         |
| `--nkzw-duration-fast`    | 120 ms  | Checkboxes, menus and tooltips        |
| `--nkzw-duration-normal`  | 140 ms  | Dialogs, switches and carets          |
| `--nkzw-duration-press`   | 180 ms  | Button presses and notification fades |
| `--nkzw-duration-lift`    | 220 ms  | Card elevation                        |
| `--nkzw-duration-spring`  | 250 ms  | Playful and subtle scaling            |
| `--nkzw-duration-enter`   | 320 ms  | Notification travel                   |

Start with `--nkzw-ease` for changes of state. Use `--nkzw-ease-out` for fades, `--nkzw-ease-enter` for a surface arriving in place and `--nkzw-ease-spring` for tactile feedback. Keep exits at least as quick as entrances.

```css
@media (prefers-reduced-motion: no-preference) {
  .caret {
    transition: rotate var(--nkzw-duration-normal) var(--nkzw-ease);
  }
}
```

Keep focus, typing and direct manipulation immediate. Shimmer cycles, slide transitions and report playback keep their own timing.

## Choose a variant

Import these components from `@nkzw/design`. Omit the optional styling and content props to use the defaults.

| Component                                                     | Prop         | Default     | Other options                                      |
| ------------------------------------------------------------- | ------------ | ----------- | -------------------------------------------------- |
| `TagInput`                                                    | `variant`    | `soft`      | `outline`, `color`                                 |
| `Button`                                                      | `appearance` | `flat`      | `raised`, `tinted`                                 |
| `SegmentedControl`                                            | `variant`    | `inset`     | `bordered`, `accent`                               |
| `CopyButton`                                                  | `variant`    | `primary`   | `quiet`                                            |
| `Avatar`                                                      | `variant`    | `squircle`  | `circle`, `color`                                  |
| `Select`, `TextField`, `Textarea`, `NumberInput`, `Typeahead` | `variant`    | `outline`   | `filled`, `inset`, `quiet`                         |
| `Holo`                                                        | `variant`    | `spectrum`  | `opal`, `prism`, `aurora`, `gold-leaf`, `titanium` |
| `Shimmer`, `TextShimmer`                                      | `variant`    | `silver`    | `pearl`, `pulse`                                   |
| `Badge`                                                       | `variant`    | `soft`      | `outline`                                          |
| `Tooltip`                                                     | `content`    | Text label  | Add `shortcut` or `description`                    |
| `DropdownMenu`                                                | `items`      | Text labels | Optional `icon` and `shortcut` per item            |

Use `appearance` for the button surface and `variant` for emphasis. A primary button can be flat, raised or tinted.

Use `iconOnly` to hide the label on `Button` or `CopyButton`. Both support `small`, `medium` and `large` sizes. Medium follows the current density.

`Button`, `Badge` and `Dialog` accept `neutral`, `success` and `danger` tones. `Note`, `Notice` and `Notification` also support `note` and `warning`. A danger notice or notification announces an alert by default.

Use `wide` on `SegmentedControl`, `TabList` and `Tabs` to share the available width. Tabs do this by default. The older `narrow` flag is equivalent to `wide={false}`. On both Markdown editors, prefer `aria-label` over `ariaLabel`.

Existing code can keep using `tags` and `setTags` on `TagInput`, `ratio` on `Image` and the `with-label` and `icon-only` variants on `CopyButton`. Prefer `value` and `onChange`, `aspectRatio` and `iconOnly` in new code.

## Fields and settings

`Field` links a visible label, optional description and validation error to one form control. Spread its render argument onto the input. Use `layout="inline"` for settings rows and the default stacked layout for longer forms. `Fieldset` groups related inputs under a native legend.

By default, stacked labels, hints and errors align with the leading border of the input. Set `labelAlign="text"` on a `Fieldset` or a single `Field` to align them with the entered text instead. A field can override its group with `labelAlign="border"`. The legend stays at the group edge and inline layouts keep their own column alignment.

```tsx
import { Field, Fieldset, Switch, TextField } from '@nkzw/design';
import { useState } from 'react';

export function Preferences() {
  const [wrap, setWrap] = useState(true);
  return (
    <Fieldset legend="Editor">
      <Field label="Code font" description="Leave empty to use Fira Code.">
        {(input) => <TextField {...input} name="font" />}
      </Field>
      <Switch checked={wrap} label="Wrap long lines" onChange={setWrap} />
    </Fieldset>
  );
}
```

Use `Switch` for a setting that takes effect immediately and `Checkbox` for a choice submitted with a form. The checkbox uses an 18 px squircle, or 16 px at compact density. Both use a native checkbox input and accept `checked` with either `onChange` or an async `action`. Commit the next boolean in the parent after saving.

`Textarea` grows and shrinks with its content, starting at `rows` (four by default). Use `<Textarea autoGrow={false} rows={4} />` for a fixed height with internal scrolling. Neither mode shows a resize handle by default. Browsers without CSS `field-sizing` support use the fixed height. `Textarea` commits edited, valid text on blur and keeps Enter available for new lines.

`Settings` provides section navigation, a heading and an optional `actions` slot. Pass `sections` with a stable `value`, a `label` and optionally an `icon` per section. Supply the current `value`, an `onChange` or `action` handler and the current section as children. Keep drafts in the parent across section switches. Use it on a page or as the only child of a wide `Dialog`.

Use `--nkzw-canvas` for navigation backgrounds and `--nkzw-nav-selected` with `--nkzw-accent` for the current item. Reserve `--nkzw-hover` for inactive items under the pointer. When customizing a sidebar, check the selection against its actual background in both themes.

## Add tags

`TagInput` composes the standalone `@nkzw/typeahead`. Pass a stable data source and the selected values. Selecting a suggestion clears the input and removes the option from the list. Backspace in an empty input removes the last tag.

With `action`, you can keep searching, adding and removing tags during a save. React queues the complete lists in edit order with `useActionState`. Return the save promise and update `value` on success. When the queue finishes, the input shows the last list the parent committed.

```tsx
import { TagInput, TypeaheadDataSource, TypeaheadDataSourceEntry } from '@nkzw/design';
import { useState } from 'react';

const source = new TypeaheadDataSource<string>();
const entries = ['Web', 'Mobile', 'Design'].map(
  (name) => new TypeaheadDataSourceEntry(name, name, name),
);
source.addEntries(entries);

export function Tags() {
  const [tags, setTags] = useState<ReadonlyArray<string>>([]);
  return (
    <div data-nkzw="auto">
      <TagInput
        dataSource={source}
        emptySuggestions={entries}
        label="Tags"
        placeholder="Add a tag…"
        onChange={setTags}
        value={tags}
      />
    </div>
  );
}
```

Apollo offers `variant="soft"` (default), `variant="outline"` and `variant="color"`. Color cycles through three tints.

For the unstyled component, use `import { TagInput } from '@nkzw/design/tag-input'`. The named export from `@nkzw/design/unstyled` resolves to the same module. Both include the typeahead behavior without CSS. Apollo loads the shared stylesheet.

For objects, pass `stringify` for the visible text and `toValue` for the entry’s unique string value. To accept new tags, pass `createEntry` to construct an entry from the query.

## Customize a typeahead

`Typeahead` shows a search icon by default. Set `icon={false}` to hide it on any field variant, for example `<Typeahead dataSource={people} icon={false} inputProps={{ 'aria-label': 'Find a person' }} variant="inset" />`. The suggestions keep their own surface.

The older `plain` and `with-icon` variants still render an outline with the icon hidden or shown respectively. An explicit `icon` prop takes precedence.

Set `clearable` on `Typeahead` to show a clear button when the field has editable text. It clears the query, dismisses suggestions and keeps focus in the input. Use `clearLabel` to translate “Clear search”.

## Filter a list

Use `SearchField` from `@nkzw/design` with `aria-controls` set to the list ID and an optional input `ref`. The unstyled `matchesQuery(value, query)` helper from `@nkzw/design/unstyled` matches the letters of the query in order, ignoring case.

## Style a slider

Use `nkzw-slider` on a labelled native range input. Set `--nkzw-slider-position` to the fraction of the range filled, from 0 to 1. Customize `--nkzw-slider-thumb`, `--nkzw-slider-track` and `--nkzw-slider-fill` for the thumb size, track height and fill color.

```html
<label>
  Spacing
  <input
    class="nkzw-slider"
    type="range"
    min="0"
    max="48"
    step="4"
    value="12"
    style="--nkzw-slider-position: 0.25"
    oninput="this.style.setProperty('--nkzw-slider-position', this.valueAsNumber / 48)"
  />
</label>
```

## Size a segmented control

Apollo’s `SegmentedControl` fits its content by default. Set `wide` to span the container. Choices share the available space up to 200 px each and scroll horizontally when space is tight. Set `--nkzw-segment-max-width` on the group or a parent to change the cap. For plain HTML add `nkzw-segments-wide` to `nkzw-segments`.

Use `AdaptiveSelect` when the available width varies. It fits as many complete labels as the row allows, keeps the selected option visible in the last slot and puts the rest in a menu. When two shortcuts no longer fit alongside the menu, it shows a single dropdown. Set `overflow="order"` to keep the shortcuts fixed or `overflow="menu"` to skip partial rows. Set `maxSegments={3}` to always use a menu for longer lists.

```tsx
import { AdaptiveSelect } from '@nkzw/design';

<AdaptiveSelect
  label="Range"
  options={['Day', 'Week', 'Month', 'Quarter', 'Year'].map((value) => ({ label: value, value }))}
  value={range}
  onChange={setRange}
/>;
```

Use the radio group for a single choice such as a date range. For switching panels, apply `nkzw-segments nkzw-segments-wide` to a tab list and `nkzw-button` to its tabs. Tabs share the full row equally by default. Add `data-narrow` to the tab list to use the 200 px cap. The active style follows `aria-selected`. Use a tabs primitive to handle keyboard navigation and associate each tab with its panel.

## Dialogs and commands

`Dialog` and `CommandPalette` are controlled overlays. Keep them mounted inside the nearest Apollo theme, pass `open` and `onOpenChange`, and let Base UI manage focus and dismissal.

```tsx
import { Button, Dialog } from '@nkzw/design';
import { useState } from 'react';

export function Archive({ archive }: { archive: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Archive</Button>
      <Dialog
        action={archive}
        confirmLabel="Archive"
        description="You can restore the project later."
        onOpenChange={setOpen}
        open={open}
        title="Archive project?"
      />
    </>
  );
}
```

Dialogs and command palettes blur the page behind them by 3 px. Stacked dialogs share one visible backdrop. Set `--nkzw-backdrop-blur` on the theme to adjust it. Reduced transparency disables the blur.

A confirmation blocks dismissal and duplicate submissions while its action runs. Return `false` to keep it open for a retry. Otherwise it closes when the action resolves and `busy` is false. Pass `busy={pending}` for a queued dispatch that returns `void`. Use a promise when the result determines whether to close. Rejections propagate to the React error boundary. For inline recovery, supply a custom `footer` and control the `busy` and `open` props in the host. The size options are `small`, `default` and `wide`.

Use `CommandPalette` with a list of commands and one `action` receiving the selected value. Search matches characters in order across the label and optional keywords. Arrow keys move the highlight, Enter runs a command and Escape dismisses the palette.

```tsx
<CommandPalette
  action={runCommand}
  commands={[
    { label: 'Open project', shortcut: '⌘ O', value: 'open' },
    { keywords: 'preferences', label: 'Settings', value: 'settings' },
  ]}
  onOpenChange={setOpen}
  open={open}
  shortcut
/>
```

Enable `shortcut` on one mounted palette to register **⌘ K** and **Ctrl K**. Omit it when the host manages shortcuts. Shortcut labels on individual commands are display hints.

## Tooltips, menus and selects

Use `Tooltip` with a short label in `content`. Add `shortcut="P"` for a key hint or `description="Keep this project at the top of the list."` for supporting text. Give the trigger an accessible name. It must forward its ref and event handlers. Put interactive content in a menu or dialog.

Use text labels by default for dropdown items. Add icons when they help people scan a long menu or distinguish actions in context.

Use `DropdownMenu` for commands. The action receives the item’s value. Items can include an icon, a shortcut hint, a disabled state or a danger tone. The host registers shortcuts. Both overlays use Base UI and share their trigger’s Apollo palette.

Use `Select` to choose a value. It renders a native select with an Apollo caret. Pass `onChange` for immediate changes or `action` for asynchronous changes. Both receive a string.

```tsx
import { Button, DropdownMenu, Select, Tooltip } from '@nkzw/design';

type Props = {
  view: string;
  setView: (view: string) => void;
  archive: () => Promise<void>;
  pin: () => Promise<void>;
};

export function Controls({ view, setView, archive, pin }: Props) {
  return (
    <div className="nkzw-row" data-nkzw="auto">
      <Tooltip content="Keep this project at the top of the list">
        <Button action={pin}>Pin</Button>
      </Tooltip>
      <DropdownMenu
        label="Actions"
        items={[{ label: 'Archive', value: 'archive' }]}
        action={archive}
      />
      <Select aria-label="View" value={view} onChange={setView}>
        <option value="day">Day</option>
        <option value="week">Week</option>
      </Select>
    </div>
  );
}
```

## Show a notification

Use `Notification` from `@nkzw/design` for a short update at the top of the viewport. The default surface is white in light mode and dark in dark mode. Use `tone="success"` for a green update. The host controls visibility and timing. Keep failures that need attention beside the affected control.

```tsx
<Notification onDismiss={dismiss} actionLabel="Refresh" action={refresh}>
  New changes available
</Notification>
```

Use Phosphor icons by default, imported individually from paths such as `@phosphor-icons/react/CaretRight`.

## Inline notes

Use `Note` for guidance that belongs next to the content it explains. Use `Notice` for a changing status or an error with a recovery action, and `Notification` for temporary feedback.

```tsx
import { Note } from '@nkzw/design';

<Note tone="warning">
  Merges into <code>release/2.4</code> (default <code>main</code>)
</Note>;
```

The default is compact with a blue tint. Set `tone` to `warning`, `danger`, `success` or `neutral` for yellow, red, green or gray. Add a `title` above the message or set `inlineTitle` to keep it on the same line. Choose `variant="rule"` or `variant="border"` for a side rule or an outline. The default role is `note`.

## Loading states

Use `Shimmer` when the shape of the incoming content is known. It keeps the children mounted and reserves their space while making them invisible and inert. Wrap plain text, a native element or a custom component. Use one wrapper per shape. Pass `as="span"` for inline text. When the content is missing, provide a representative placeholder or reserve space with `style`. If the final content has different dimensions, it can still move the layout. Keep surrounding layout and already available content visible. A placeholder is only a visual cue, so announce meaningful progress from the surrounding region.

```tsx
import { Avatar, Button, Shimmer } from '@nkzw/design';

<Shimmer loading={loading} variant="pearl">
  <Avatar name={name} url={url} />
</Shimmer>

<Shimmer as="span" loading={loading}>{name ?? 'Full name'}</Shimmer>

<Button action={save} shimmer>Save changes</Button>
```

`Shimmer` defaults to `loading={true}` and `variant="silver"`. Silver gives a neutral sweep, Pearl adds a subtle blue and violet reflection, and Pulse varies brightness. All three stay still with reduced motion. For an action, set `shimmer` on the button itself to keep its label visible. A bare `shimmer` uses Silver. Choose a different finish with `shimmer="pearl"` or `shimmer="pulse"`. Buttons only show the effect while their action is pending, and the effect is off by default.

In HTML use `<div class="nkzw-shimmer" data-nkzw-shimmer="silver" aria-busy="true" inert>…</div>`. Remove both `aria-busy` and `inert` when content is ready. Only include placeholders when the page can actually load content.

## Animate a progress label

Use `TextShimmer` for words people can read while work continues. It inherits the surrounding typography and keeps the same text in the layout when loading ends. Import it from `@nkzw/design` or directly from `@nkzw/design/text-shimmer`.

```tsx
import { TextShimmer } from '@nkzw/design';

<TextShimmer loading={pending} variant="pearl">
  Reviewing changes
</TextShimmer>;
```

Silver sweeps across the letters. Pearl adds blue and lilac. Pulse changes the brightness of the whole label. Set `duration` in milliseconds and `intensity` from 0 to 100, or use the timing and intensity in `textShimmerDefaults` for each variant. Set `paused` to freeze the reflection. With reduced motion, forced colors or print, the text keeps its ordinary color.

## Holo titles

Import `Holo` from `@nkzw/design/holo` to load just the effect and its motion tokens on a custom site.

Wrap the text of a name or heading in `Holo`. It inherits the surrounding type and follows the pointer over the letters. The default Spectrum finish appears on hover or press and when a parent link or button has keyboard focus.

```tsx
import { Holo } from '@nkzw/design/holo';

<a href="/"><Holo>Apollo</Holo></a>
<h1><Holo mode="always" variant="prism">Projects</Holo></h1>
```

Use `mode="always"` to keep the reflection visible between interactions or `mode="static"` for a fixed highlight. Reduced motion stops pointer tracking. Forced colors and print show the original text. `holoVariants` lists the six finishes.

For a fixed reflection in standalone HTML, use `<span class="nkzw-holo" data-nkzw-holo="spectrum">Apollo<span aria-hidden="true">Apollo</span></span>`. The report renderer includes the CSS when it sees `data-nkzw-holo`.

## Charts and data tables

Import `LineChart`, `RankedBars`, `Histogram`, `ChangeChart`, `StackedArea` or `ScatterPlot` from `@nkzw/design/charts`. Charts render the visualization alone. Show a `DataTable` beside the chart when the exact values matter. Reserve `Disclosure` for optional rows that repeat the labeled chart. Set `download` on the table to offer the same rows as CSV.

```tsx
import { DataTable, Disclosure } from '@nkzw/design';
import { LineChart } from '@nkzw/design/charts';

export function Memory({ samples }: { samples: { time: string; memory: number }[] }) {
  return (
    <div className="nkzw-stack">
      <LineChart
        labels={samples.map(({ time }) => time)}
        series={[{ name: 'Heap', values: samples.map(({ memory }) => memory) }]}
        title="Memory usage"
        unit="MB"
      />
      <Disclosure title="View data">
        <DataTable
          columns={['Time', 'Heap (MB)']}
          download="memory.csv"
          label="Memory usage"
          rows={samples.map(({ time, memory }) => [time, memory])}
        />
      </Disclosure>
    </div>
  );
}
```

## Optional interactions

Import each interaction from its own entry point. The root entry leaves these modules and their styles out. Supply your own images and card content.

| Import                              | Use                                                                                                                   |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `@nkzw/design/direct-manipulation`  | `DirectManipulation` adjusts a value by moving a handle on a scene or scrubbing a filmstrip.                          |
| `@nkzw/design/selective-undo`       | `SelectiveUndo` previews and reverses independent changes on the result or in an edit stack.                          |
| `@nkzw/design/shared-framing`       | `SharedFraming` uses a shared focus or pinned subjects to crop one source across multiple formats.                    |
| `@nkzw/design/elastic-budget`       | `ElasticBudget` redistributes whole units with linked sliders or a three-way mixing pad.                              |
| `@nkzw/design/expandable-surface`   | `ExpandableSurface` opens a collection item in place with a folio or panorama layout.                                 |
| `@nkzw/design/image-atmosphere`     | `ImageAtmosphere` samples a palette for a pigment wash or diffuses the image as a light spill.                        |
| `@nkzw/design/exploded-view`        | `ExplodedView` separates transparent layers in depth or side by side with playback and visibility controls.           |
| `@nkzw/design/interactive-equation` | `InteractiveEquation` links an inline expression or a grid of inputs to a draggable curve.                            |
| `@nkzw/design/linked-exploration`   | `LinkedExploration` synchronizes a crosshair across charts and related entries.                                       |
| `@nkzw/design/card-stack`           | `CardStack` lets people browse a fan (default), deck or row by pointer or keyboard.                                   |
| `@nkzw/design/path`                 | `Path` keeps the filename and nearest folders readable. Use `shortening="middle-ellipsis"` to fold whole folders.     |
| `@nkzw/design/scrubber`             | `Scrubber` lets people drag a number, type a value or step with the arrow keys.                                       |
| `@nkzw/design/animated-number`      | `AnimatedNumber` counts, slides or fades to a new value and respects reduced motion.                                  |
| `@nkzw/design/comparison-lens`      | `ComparisonLens` reveals a second layer through a circle, squircle or split view.                                     |
| `@nkzw/design/image-accent`         | `useImageAccent` and `ImageAccent` map an image to an Apollo accent with a fallback for unreadable or neutral images. |
| `@nkzw/design/generative-mark`      | `GenerativeMark` draws a decorative SVG from a seed.                                                                  |

Use `<Path inline path={path} />` to leave room for neighboring controls. Inside a button, add `focusable={false}` so the button owns keyboard focus while the path still supports hover and right-click to copy.

`CardStack` and `Scrubber` take a controlled `value` with either `onChange` or an async React `action`. Set `arrangement="row"` to show a selected card above its thumbnails, or add `rowPreview={false}` for just the strip. `InteractiveEquation` follows the same pattern with a controlled `index`. Use `onChange` for live calculations. With `action`, dragging previews a change and releasing the pointer submits it once.

`DirectManipulation`, `SelectiveUndo`, `SharedFraming` and `ElasticBudget` also accept a controlled `value` with either `onChange` or `action`. The host renders the scene, applies edits and decides how to use the crop bounds or allocated units. For portable reports, see the [offline interaction recipes](../design/skills/report/references/interactions.md).

## Code blocks

Import `CodeBlock` from `@nkzw/design/code-block`. Pass `code` and an optional file `name`, or use `files` with an array of `{ name, code }` entries for tabs. Copy uses the active file. Set `language` on a block or each file. TypeScript and JavaScript share the default TSX highlighter. Other supported languages load on demand. Use `text` to skip highlighting.

## Render Markdown

```tsx
import { Markdown } from '@nkzw/design/markdown';

<Markdown headingOffset={1}>{source}</Markdown>;
```

Use `Markdown` to read a document without installing the editor. It renders with `@pierre/words` and Apollo. Set `headingOffset={1}` under a page title so a top-level heading becomes an h2. The default is 0. Use `ligatures={false}` to disable Fira Code ligatures.

Fenced code uses `CodeBlock` with a copy button and the fence language. Add `title="main.ts"` after the language for a filename. Tables, task lists and footnotes are supported. Raw HTML is omitted except for `<details>` and `<summary>`, which use `Disclosure`. Images can load from external URLs.

Start a blockquote with a marker on its own line to render a titled note.

```md
> [!TIP]
> Run the build twice to measure the cache.

> [!CONTEXT]
> Each build starts with a clean output directory.
```

`[!NOTE]`, `[!TIP]` and `[!IMPORTANT]` use blue. `[!CONTEXT]` and `[!NEUTRAL]` use gray, `[!WARNING]` uses yellow, `[!CAUTION]` and `[!DANGER]` use red, and `[!SUCCESS]` uses green.

## Markdown and emoji

Use `@nkzw/design/emoji` for a searchable picker in any React form. Its `action` receives the selected Unicode text or an image shortcode. The picker imports its styles and follows the nearest Apollo appearance.

```tsx
import { EmojiPicker, githubEmoji } from '@nkzw/design/emoji';
import { useState } from 'react';

const emoji = { ...githubEmoji, approved: '✅', logo: { src: '/logo.png' } };

export function Reaction() {
  const [reaction, setReaction] = useState('');
  return (
    <div data-nkzw="auto">
      <EmojiPicker action={setReaction} emoji={emoji} iconOnly={false} label="Add reaction" />
      <output>{reaction}</output>
    </div>
  );
}
```

Omit `emoji` to use GitHub names and aliases. Supply just your own map to replace the defaults. Image-only GitHub entries use GitHub’s asset host when visible.

For live Markdown syntax, use the experimental [Markdown source editor](../editor/README.md#experimental-markdown-source-editor) from `@nkzw/design-editor/source`. Heading markers stay inline until the editor has room for them in the margin. Use `headingMarkers="inline"` or `headingMarkers="hanging"` for a fixed layout. All formatting characters remain editable.

Open **Text editing** in the library to switch between Document and Markdown while editing one draft. Document edits can normalize the Markdown. The API reference follows the selected view.

For rich text, install [`@nkzw/design-editor`](../editor/README.md) alongside `@nkzw/design`. This separate package owns the Tiptap dependencies. Its `MarkdownEditor` accepts the same emoji map, supports inline shortcode completion and exchanges Markdown with the app.

## Build a docs site

Use `$docs` or start a static site with Vite+ and Apollo.

```sh
pnpx @nkzw/design docs --new my-docs
cd my-docs
pnpm install
pnpm dev
```

Set the site’s address in `docs.config.ts` and edit the Markdown in `docs/`. Run `pnpm build` and upload `dist/` to any static host. The build includes search, `llms.txt` and a Markdown copy of each page.

## Generate a report

Use `$report` or start an editable React project with Vite+ and Apollo.

```sh
pnpx @nkzw/design report --new my-report
cd my-report
pnpm install
pnpm build
```

The project starts with a clean workspace. To copy a working example, append its name to the creation command, as in `pnpx @nkzw/design report --new my-report performance`. Edit `Report.tsx` and run `pnpm build` again. Share `report.html` on its own. The build renders the initial page and embeds the client code so readers can use the experiment offline. Build only trusted sources.

[ReportWorkspace](../design/skills/report/references/react.md) from `@nkzw/design/report-workspace` links to each section from a sticky rail. Use any Apollo component inside a section. Keep the experiment, comparison and next action connected through the same React state. See the [report guide](../design/skills/report/SKILL.md) for performance, architecture, planning, debugging, comparison and budget examples.

### Generate from an HTML fragment

For simple documents, keep the lightweight generator.

```sh
pnpx @nkzw/design report body.html "Response times" > report.html
```

In Node, call `await renderReport({ title, body, theme })` from `@nkzw/design/reports` with a trusted HTML fragment. Escape dynamic text. The generator embeds Fira Code, the preset and any required search or copy controls. Static reports work without JavaScript.

Start with `<main class="nkzw-page nkzw-report">` for a reading column. Keep the heading and subtitle on the page and group each explanation with its controls in a `nkzw-panel nkzw-stack` box. For longer reports, wrap the page and a navigation landmark in the [sidebar layout](../design/skills/report/references/html.md#give-readers-a-way-back). In React, use `Page` from `@nkzw/design/layout` and `Box` from `@nkzw/design`.

For a [wide demo with notes](../design/skills/report/references/html.md#frame-a-demo), keep both classes and add `data-nkzw-width="wide"`. Keep the demo, assumptions, key evidence and limitations visible. Reserve `Disclosure` for material readers can skip entirely, such as raw logs. `renderReport` styles native `details` with a leading `summary` without client scripts.

For editable prose, use `<div data-nkzw-editor="Notes"></div>` with an accessible name and optional escaped Markdown inside. The generator includes the toolbar-free Tiptap editor only for reports that use it. Read `element.dataset.value` on `change` for the current Markdown.

Plain static documents omit the embedded fonts when no code or monospace styling is present. Documents with scripts retain them for dynamic content.

Fira Code ligatures are enabled by default in Markdown source, inline code and code blocks. Set `data-nkzw-ligatures="false"` on an app, section or `<pre>` to disable them, or pass `ligatures={false}` to either Markdown editor. Set `data-nkzw-ligatures="true"` to enable them again inside a disabled section. The source and copied text stay unchanged.

For highlighted code use `<pre><code class="language-tsx">…</code></pre>` with escaped source. Apps can call `highlightCode(source, 'tsx')` from `@nkzw/design/code` during generation. Both use `@pierre/highlights` with Licht and Dunkel. The theme root controls which palette is visible.

Use the [offline controls](../design/skills/report/references/interactions.md) to explore tradeoffs and synchronized measurements, adjust inputs, animate results or inspect layered images. The generator includes only the requested entries and their shared dependencies. The [worker example](../design/skills/report/assets/workers.html) combines a curve, an adjustable memory budget and linked charts in a single file.

For [technical reports](../design/skills/report/SKILL.md), lead with the recommendation and tradeoff, let readers change an assumption or trace an event through the evidence, then finish with the method and data. Use `data-nkzw-steps` for reader-paced walkthroughs, `data-nkzw-player` for animated visual sequences and `data-nkzw-bars` for sorted comparisons. See the [filtering example](../examples/technical.js) and its [recorded samples](../examples/timings.json).

## Review design alternatives

Install `@nkzw/design-editor` alongside `@nkzw/design` for React mockups. Import `MockupWorkspace` from `@nkzw/design/mockups` in a dedicated React page. The sidebar and dialog use a toolbar-free Tiptap editor and store notes as Markdown in the existing JSON format.

Each decision has one task and a set of alternatives. The workspace letters each set in order, starting at A. Keep option order stable within a revision. Add a `recommendation` with an option ID and a short reason to show advice in Overview and Preview. Advice never records a choice. JSON keeps the semantic choice ID and exports the letter and recommendation separately.

A new review opens in Overview when there are multiple decisions and in Preview when there is just one. Choose records a pick. Opening a preview leaves the pick unchanged. When you’re ready, tell your agent “choices made” to have it apply the approved designs locally and verify the result.

Review choices groups the picks in a gallery. Open one to use it, step through the others or choose Compare to revisit alternatives. The Decisions popover holds the summary, notes and JSON transfer. Press `?` to see shortcuts, including `O` for Overview, `C` for Review choices and `N` for the next unresolved decision.

```tsx
import { MockupWorkspace, type MockupReview } from '@nkzw/design/mockups';

const review: MockupReview = {
  id: 'search',
  title: 'Search',
  decisions: [
    {
      id: 'results',
      title: 'Results',
      task: 'Find the most recent article.',
      recommendation: {
        option: 'rows',
        reason: 'Aligned dates make the newest article easier to spot.',
      },
      revision: 'dates',
      options: [
        { id: 'rows', label: 'Rows', description: 'Scan dates in one column.' },
        { id: 'cards', label: 'Cards', description: 'See a preview of each article.' },
      ],
    },
  ],
};

function Review() {
  return <MockupWorkspace review={review} render={({ variant }) => <Results layout={variant} />} />;
}
```

By default, the overview scales each 960 × 618 preview to fit its tile and unmounts distant previews. For lightweight content such as text drafts, set `thumbnailMode="natural"` on `MockupWorkspace`. This keeps all thumbnails mounted and lets their content determine the row height as you scroll.

The renderer receives `decision`, `variant`, `choices` and `thumbnail`. Use the same starting state for each variant. Keep keyboard handlers and side effects out of thumbnails. Pass `renderChoices` to offer **Preview flow** when multiple decisions form a distinct flow. Omit it if the regular preview already covers that flow. The workspace hides the control for a single decision. The play button becomes available after the first choice and turns blue when every decision has a choice. Unresolved decisions use the first option for previews only.

Hold Shift and click a detail, or select **Comment** and tap it. Markdown comments save as you type. Click outside to close. Hover over a bubble to read the comment and click the text to edit it. To remove it, click the bubble and choose **Delete comment**. The comment stays with the variant you saw. For items that move, add a unique `data-nkzw-anchor` such as `data-nkzw-anchor="article-title"`. The export includes the target, pixel coordinates, preview dimensions and any options shown together.

A blue star marks the recommendation. Choosing it turns the star gold. Choosing a different option gives it a gold check. **Request changes** clears approval and keeps your feedback. For feedback about the whole decision, use **Add note**.

The optional `appearance` prop accepts `marker` (default `bubble` or `cursor`), `recommendation` (`star` or `text`), `selection` (`gold` or `green`), `actions` (`tint` or `neutral`) and `flow` (`toolbar` or `sidebar`).

Use letters, digits, underscores and hyphens in IDs and revisions. Keep IDs stable across builds. Change a decision’s revision when its design or task changes. Its previous choice and notes remain available while the other decisions stay settled. The workspace owns the `#mockups/` URL fragment and stores drafts by review ID in the browser. Pass `embedded` to leave the page URL alone and handle shortcuts only inside the workspace. Use Decisions to copy a summary or transfer JSON between browsers.

To collect decisions locally, build a self-contained HTML file with one top-level workspace and run the following command.

```sh
pnpx @nkzw/design mockup review.html
```

Share the printed loopback URL with the reviewer on this machine. The first edit writes `review.decisions.json` beside the HTML in the same format as **Export JSON**. Read the file directly to see choices, notes, recommendations and unresolved decisions. Keep it out of version control. Reuse the same filenames across builds. Add `--port 4196` to reuse a URL after restarting. Opening the HTML directly still saves only in the browser.

For a shared review, pass an `endpoint` managed by the host. GET returns an ETag and either JSON `null` or the saved `{ schema: 1, review, records }`. PUT sends that object with `If-Match`. Check the version and write atomically, returning a new ETag on success or HTTP 412 on a conflict. The reviewer can export the local draft before reloading shared decisions.

## Style a ReMDX deck

Use `@nkzw/remdx` 21.1.1 or later in your presentation. Replace the template’s renderer and stylesheet imports in the entry with the Apollo renderer.

```js
import { render } from '@nkzw/design/remdx';

void render(document.getElementById('app'), import('./slides.re.mdx'));
```

Apollo includes Fira Code, dual-theme Shiki and Pierre highlighting, and a directional reveal between slides. The reveal enters in 500 ms and fades the outgoing slide in 360 ms. ReMDX respects reduced motion. Slide front matter such as `transition: none` and custom `Themes` and `Transitions` exports take precedence.

The deck follows the system appearance. Move the pointer to the top right or tab to Appearance to choose System, Light or Dark. Press Escape to return to slide navigation. The selection lasts for the current session in the page. For a fixed presentation, pass `{ appearance: 'dark', appearancePicker: false }` as the third argument to `render`. The defaults are `'auto'` and `true`.

For styling alone, import `@nkzw/design/remdx.css`. The CSS supports `data-nkzw-remdx="light"` or `"dark"` on `<html>`. The `Themes` and `slideTransition` exports from `@nkzw/design/remdx` are available separately for custom renderers. Override `--background-color`, `--text-color`, `--font-size` and `--font-mono` on `:root` to customize the deck.
