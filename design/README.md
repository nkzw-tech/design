# @nkzw/design

[Try Apollo](https://design.nakazawa.tech/) · [Explore all components](https://design.nakazawa.tech/components) · [Read the guide](https://github.com/nkzw-tech/design/blob/main/docs/guide.md)

For the installed version, start with `node_modules/@nkzw/design/docs/index.md`. Each component has a Markdown reference with example code. Open `docs/library.html` in the package to try the entire library offline.

Import Apollo components from `@nkzw/design`. For a custom design, use the primitives from `@nkzw/design/unstyled` or the CSS variables from `@nkzw/design/tokens.css`.

Install with `pnpm add @nkzw/design` in a React 19 app with React DOM. Import Apollo in the client entry or a shared component to include its styles. Node can render the same components on the server without a CSS loader. Place `data-nkzw="auto"` on a common ancestor to follow the system appearance.

```tsx
import { Button } from '@nkzw/design';

export function Save({ save }: { save: () => Promise<void> }) {
  return (
    <div data-nkzw="auto">
      <Button action={save}>Save</Button>
    </div>
  );
}
```

Create an interactive React report with `pnpx @nkzw/design report --new my-report`. Edit `Report.tsx`, then run `pnpm install` and `pnpm build` in the new directory to produce a standalone `report.html`. See the [report examples](skills/report/SKILL.md).

Create a static docs site from Markdown with `pnpx @nkzw/design docs --new my-docs`.

For a trusted HTML fragment, use `renderReport` from `@nkzw/design/reports` to generate standalone HTML in Node.js. Install `@nkzw/design-editor` alongside `@nkzw/design` for rich text, Markdown editing or interactive design reviews with `@nkzw/design/mockups`.

Serve a standalone mockup locally with `pnpx @nkzw/design mockup review.html`. Feedback is saved to `review.decisions.json` beside the HTML.

Use Node 24 or newer for the CLI. Run `pnpx @nkzw/design install` to install the [design](skills/design/SKILL.md), [docs](skills/docs/SKILL.md), [report](skills/report/SKILL.md) and [mockup](skills/mockup/SKILL.md) skills.
