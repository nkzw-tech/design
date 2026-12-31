# Apollo

A design system for every app, interactive report and mockup.

[Try Apollo](https://design.nakazawa.tech/) · [Explore all components](https://design.nakazawa.tech/components) · [Read the guide](docs/guide.md)

Apollo is [Nakazawa Tech’s](https://nakazawa.tech/) design system for React. Try a [card stack](https://design.nakazawa.tech/components#card-stack), drag a number with a [scrubber](https://design.nakazawa.tech/components#scrubber) or build a [tag input](https://design.nakazawa.tech/components#tag-input). Change the props in the component guide and copy the resulting code into your app.

## Get started

In a React 19 app with React DOM, install the package with Node.js 24 or newer.

```sh
pnpm add @nkzw/design
```

Import a component and put `data-nkzw="auto"` on a shared parent. The browser bundle includes Apollo’s styles and follows the system appearance.

```tsx
import { Button } from '@nkzw/design';

export function SaveChanges({ save }: { save: () => Promise<void> }) {
  return (
    <main data-nkzw="auto">
      <Button action={save}>Save changes</Button>
    </main>
  );
}
```

Return the promise from `action` and the button prevents repeat submissions while keeping its label in place. [Selection controls](docs/guide.md#save-a-selection) can show the next value while your app saves it.

## Make it yours

[Customize Apollo](https://design.nakazawa.tech/) to see how accent, corner shape and control size work together. Copy the setup prompt for your agent or run `pnpx @nkzw/design setup` to choose in the terminal. The command prints the code and leaves your files untouched.

```tsx
<main data-nkzw="auto" data-nkzw-accent="purple" data-nkzw-shape="rounded" data-density="compact">
  <Button>Continue</Button>
</main>
```

Already have a visual style? Use [unstyled controls](docs/guide.md#customize-an-app) from `@nkzw/design/unstyled` or import just the [CSS variables](docs/guide.md#use-the-variables-on-their-own) from `@nkzw/design/tokens.css`.

## Reports and mockups

Turn a [trusted HTML fragment](examples/starter.html) into a standalone report you can open offline.

```sh
pnpx @nkzw/design report body.html "Search performance" > report.html
```

- [Interactive reports](docs/guide.md#generate-a-report) can include [charts](docs/guide.md#charts-and-data-tables), linked controls and syntax-highlighted code. Use `renderReport` from `@nkzw/design/reports` to generate them in Node.js.
- [Design reviews](docs/guide.md#review-design-alternatives) let people try alternatives, record choices and leave notes. Install `@nkzw/design-editor` alongside `@nkzw/design` and import `MockupWorkspace` from `@nkzw/design/mockups`. Serve a standalone build with `pnpx @nkzw/design mockup review.html` to save feedback in `review.decisions.json`.
- [Text editing](https://design.nakazawa.tech/components#text-editing) uses the same [optional editor package](editor/README.md) for rich text and Markdown source.

## Use Apollo with an agent

```sh
pnpx @nkzw/design install
```

Restart your agent to use [`$design`](design/skills/design/SKILL.md) for apps, [`$report`](design/skills/report/SKILL.md) for reports, [`$mockup`](design/skills/mockup/SKILL.md) for design reviews and [`$docs`](design/skills/docs/SKILL.md) for documentation sites. See [installation options](docs/guide.md#install-the-agent-skills) to target a specific agent or remove the skills.

## License

[MIT](LICENSE) for the original code. See [third-party notices](THIRD_PARTY_NOTICES.md) for fonts and example assets.
