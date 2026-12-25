# Apollo website

Run `vp install` and `vp run dev` from the repository root. The guide imports both workspace packages through their public interfaces. Edit examples in `site/src/` and refresh package changes with `vp run build:package`.

Run `vp run build:site` at the root to build both packages and the guide, then `vp run preview` to check the result locally. Void server-renders the routes from `site/pages/`. The links prefetch the other route and share a wordmark transition when motion is enabled. The homepage lives at `/` and the component guide at `/components`. The interactive Async React guide at `/async-react` simulates slow and failed requests locally. Old links such as `/#button` still open `/components#button`. The streaming report at `/report` and the Busy Port design review at `/mockup` also run inline at `/#examples/report` and `/#examples/mockup`. All pages share the same saved preferences. The homepage demos use local fixtures and never talk to production accounts. Only the site loads Paper Shaders.

## Deploy

The [site workflow](../.github/workflows/deploy.yml) deploys to [design.nakazawa.tech](https://design.nakazawa.tech) on pushes to `main` or a manual run from `main` in `nkzw-tech/design`. Configure `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` as secrets in the GitHub `production` environment. The deployment step stops before invoking Void if either is missing.

To deploy locally, run `vp run build:package` and then `vp run deploy:site` at the repository root. The deploy command runs `void deploy --platform cloudflare` in the site workspace. [Void’s configuration](void.config.ts) selects the custom domain and builds the worker and browser assets. The offline examples in the root `dist/` stay local.
