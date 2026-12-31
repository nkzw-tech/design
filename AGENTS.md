# Work on @nkzw/design

Use the repository’s skills as the source of truth. Explicit requests take precedence.

- Read [`$design`](design/skills/design/SKILL.md) for all visual work, including the component library, reports, mockups and presentations.
- Follow the [writing guide](design/skills/design/writing.md) for copy, documentation and engineering estimates.
- Use [`$report`](design/skills/report/SKILL.md) for recommendations, interactive explanations and evidence.
- Use [`$docs`](design/skills/docs/SKILL.md) for documentation sites.
- Use [`$mockup`](design/skills/mockup/SKILL.md) for design alternatives and review decisions.

## Workspace

`design/` and `editor/` own the two packages. `site/` is the standalone component guide. Keep each public entry in its package’s `exports` map. Never import another workspace’s source or generated files directly. Use `$mockup` for new design reviews and keep review files out of the site.

Run `vp run dev` for local development and `vp run build:package` to refresh both packages. Void renders the routes in `site/pages/` and builds the worker and browser assets in `site/.cloudflare/output/`. Keep deployment separate from builds and package releases.

## Maintain the system

Keep behavior in unstyled controls and styling in Apollo. Keep app setup in the host. Prefer shared components and unstyled Base UI primitives. Keep optional integrations and large dependencies out of the base entry.

Use `nkzw` consistently for design system names. Prefix CSS classes with `nkzw-`, custom properties with `--nkzw-` and namespaced attributes with `data-nkzw-`. Use `dataset.nkzwAccent` for `data-nkzw-accent` and keep `data-nkzw` as the theme root. Preserve third-party names. Keep [tokens.css](design/src/tokens.css) and its imports free of component styles, font loading and layout rules. Inherit [Apollo’s corner settings](docs/guide.md#size-and-corners). Scale custom radii with `--nkzw-radius-scale` and check rounded and rectangular shapes.

Expose every reviewed variant through the public API when changing a default. Add a working example in `site/src/catalog.tsx` for each public Apollo component. Import through the public package exports, show meaningful props and keep the example, code and API in sync. Center fixed-size previews and top-align changing content in a stable frame. Put exposed text on an Apollo `Box` in the gallery and live preview. Register it in `textPreviews` unless the example already provides its own surface.

Keep examples self-contained. Exclude private project names, assets, review notes and site code from the package. Keep shared guidance in `design/skills/design` and link to it from specialized skills. All skill references must resolve after installation.

## Verify changes

Run `vp check --fix` and the checks that cover the change. For a local UI edit, use `vp run test:focus <component-slug>` or a suite such as `vp run test:focus mockups`. Check the specific interaction directly if the focused test does not exercise it. For copy-only changes, review the rendered copy and relevant links. Test skill installation with a temporary home and isolated agent directories.

Keep components and hooks compatible with React Compiler. Run `vp run test:compiler` to catch bailouts and opt-outs. Preserve manual memoization when identity matters to a ref, subscription or public API.

Run `vp run test:all` for cross-cutting changes, changes to the test runner and release checks. Reuse passing results while the relevant code is unchanged.
