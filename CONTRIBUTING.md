# Working on Apollo

Use Node.js 26.12 or newer, the pnpm version in `package.json` and Vite+.

```sh
vp install
vp run dev
```

Open the local URL printed by Vite. Site edits reload in development. Run `vp run build:package` after changing a package.

## Workspace

The private root coordinates Vite+, shared configuration, examples and integration tests. The three pnpm workspaces are siblings.

| Workspace         | Purpose                                                                     | Output                     |
| ----------------- | --------------------------------------------------------------------------- | -------------------------- |
| [design](design/) | `@nkzw/design` owns the controls, Apollo, reports, mockups, CLI and skills. | `design/dist/`             |
| [editor](editor/) | `@nkzw/design-editor` adds rich text and Markdown source editing.           | `editor/dist/`             |
| [site](site/)     | The component guide and interactive examples consume both packages.         | `site/.cloudflare/output/` |

Edit each workspace’s `src/` directory. Its `dist/` directory is generated. Import public entry points from the [design](design/package.json) and [editor](editor/package.json) export maps. The guide and its copyable examples use the same imports as a consuming app.

Run `vp run build:package` to build both packages. Run `vp run build:site` to build them and the standalone site, then `vp run preview` to preview locally. The [site](site/README.md) uses Void for development, preview and deployment to design.nakazawa.tech. The root `dist/` holds offline examples and test fixtures. No build command publishes or deploys anything.

## Examples and skills

Run `vp run build` to generate the offline guide in `dist/library.html`, standalone reports and a [sample deck](examples/slides.re.mdx). Run `vp preview --outDir dist/slides` to check the presentation.

The [filtering report](examples/technical.js) uses [recorded samples](examples/timings.json). Run `node scripts/benchmark.js` to replace the samples with local measurements, then rebuild and check the recommendation.

From a checkout, run `node design/scripts/cli.js install` to try the current version or `node design/scripts/cli.js link` to follow source edits directly.

To generate a portable mockup, mount the review at `#root` in a React entry point. Build the package first, then run `node scripts/mockups.js review.tsx review.html "Search"`. Import assets locally and check the output offline.

## Verify changes

Run `vp check --fix` for formatting, linting and types. Install the browsers once with `vp exec playwright install chromium webkit`.

| Command                          | Coverage                                                                                                         |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `vp run test:unit`               | Vitest for logic, server rendering and command-line behavior                                                     |
| `vp run test:components`         | Vitest Browser Mode for isolated React interactions in Chromium and WebKit                                       |
| `vp run test:focus text-editing` | Playwright Test for a guide slug or a suite such as `library`, `touch`, `core`, `reports`, `slides` or `mockups` |
| `vp run test:pack`               | Both tarballs in a temporary consumer, including strict types, server rendering, hydration and reports           |
| `vp run test:package`            | All checks required for npm, including compiler, bundle and offline browser tests                                |
| `vp run test:website`            | Production Void preview, guide, touch navigation, site compiler and workspace checks                             |
| `vp run test:all`                | Both pipelines                                                                                                   |

Add component behavior tests in [tests/components](tests/components). Mount a fresh component and control pending actions with a promise. Use [Playwright Test](tests/e2e) for browser journeys and [site/tests](site/tests) for website behavior. Wait for observable results with locator assertions. Keep layout measurements synchronous when a transient shift would be a bug.

Both browser suites default to reduced motion. For tests that exercise animation, call `await enableMotion()` in Vitest or `await page.emulateMedia({ reducedMotion: 'no-preference' })` in Playwright before the interaction. Verify focus and dismissal separately from transition styles.

Only the offline component gallery in WebKit reuses Playwright contexts. Each case opens a fresh document and clears file storage before the app starts. Keep tests involving navigation history, permissions, persisted preferences or hydration in separate specs with fresh contexts.

CI runs the website in parallel Chromium and WebKit jobs without retries. Playwright limits WebKit to one worker per CI job. Use `vp run test:site --project=webkit` to run a single browser locally. Download the failed job’s `browser-diagnostics` artifact (suffixed with the browser for website runs) or inspect `.local/test-results` locally. Open a Playwright trace with `vp exec playwright show-trace path/to/trace.zip`. The offline guide omits DOM snapshots to avoid copying its inline bundle at every step. Vitest captures failure screenshots.

Both packages compile React components and hooks from source with `oxc-transform-react`. Consumers get the optimized JavaScript through the normal package exports. React 19 provides the compiler runtime. Vite uses the same compiler for the site and offline controls. The package build uses tsrs for declarations and `vp check` uses it for type checking.

Run `vp run test:compiler` to check for skipped functions, compiler diagnostics and opt-outs across the packages and guide.

## Releases

The [push workflow](.github/workflows/push.yml) checks both packages on pushes and pull requests to `main`. The [website workflow](.github/workflows/deploy.yml) checks the site independently and deploys through Void only from `main` after those checks pass.

Keep the versions in [design](design/package.json) and [editor](editor/package.json) aligned. Leave the workspace root and website private. Run `vp run test:all` and verify the proposed tag with `vp run release:check v1.1.0` before signing it. Substitute the intended release version.

The [publish workflow](.github/workflows/publish.yml) runs on stable version tags such as `v0.1.0`. Its read-only build job checks both versions against the tag, builds the packages and installs the packed archives in a temporary React app. The separate `Release` job verifies the names and versions again before publishing those same archives to npm, starting with `@nkzw/design`. Only this job can request a publishing identity.

Protect `v*` tags and restrict the GitHub `Release` environment to them. For each package, check the [npm trusted publisher](https://docs.npmjs.com/trusted-publishers/) for `nkzw-tech/design`, workflow `publish.yml`, environment `Release`, with direct publishing enabled. Set up a new connection only when ready to publish within [npm’s two-day validation window](https://docs.npmjs.com/trusted-publishers/#trusted-publisher-configuration-expiry).

When the release is approved, sign a matching tag on the reviewed commit and push it with `main`. For a partial publication, rerun the failed job with its original artifacts. The workflow accepts a published version only if the registry’s archive integrity matches.
