# next-mdx-remote-client-consumers

Consumer integration and regression tests for **next-mdx-remote-client 3.0.0-beta.0**. The intention is to validate the published npm package, not its source tree or a symlink, and reuse the same fixture assertions for later releases.

## Quick start (macOS / Linux)

Use a current Node.js 24 LTS patch (or a current supported 22/26 release) for the complete framework matrix. The NMRC production-only Node runtime is checked separately; exact minimum-version checks are optional and must be explicitly run to claim verification.

```sh
npm install
npm run setup
npm run browser:install
npm run versions
npm run validate
```

`npm install` at the root installs only the browser test runner. `setup` installs each of the 12 consumers in its own directory. On first run it generates real npm lockfiles; subsequently it uses `npm ci`. Keep the generated lockfiles in version control. No npm workspaces, links, aliases to NMRC sources, `--force`, or `--legacy-peer-deps` are used. Framework and React versions are exact direct dependency versions. The initial transitive dependency resolutions will be fixed when you retain those lockfiles.

Only localhost is used by the browser harness. These are test applications, not deployable example sites. **Do not expose Next.js 14 to the public internet:** it is an unsupported historical release line and can have unpatched vulnerabilities. All MDX fixtures are trusted, local strings; do not accept untrusted MDX input.

## Matrix

| Consumer | Framework | Declared React | Rendering |
| --- | --- | --- | --- |
| node-react18 | Node | 18.3.1 | Static HTML, direct MDXRemote invocation |
| node-react19 | Node | 19.3.1 | Static HTML + async JSX streaming |
| vite-react18 | Vite 7.3.8 | 18.3.1 | CSR |
| vite-react19 | Vite 7.3.8 | 19.3.1 | CSR |
| vite-rsc-react19 | Vite 8.3.8 / plugin-rsc 0.5.39 | 19.3.1 | RSC, SSR, hydration |
| next14-app-router | Next 14.2.35 | 18.3.1 | RSC + client components |
| next14-pages-router | Next 14.2.35 | 18.3.1 | SSG and request-time SSR |
| next15-app-router | Next 15.5.29 | 19.3.1 | RSC + client components |
| next15-pages-router-react18 | Next 15.5.29 | 18.3.1 | SSG and request-time SSR |
| next15-pages-router-react19 | Next 15.5.29 | 19.3.1 | SSG and request-time SSR |
| next16-app-router | Next 16.5.0 | 19.3.1 | RSC + client components |
| next16-pages-router | Next 16.5.0 | 19.3.1 | SSG and request-time SSR |

Next App Router uses the framework's integrated React runtime. The table describes the installed React dependencies, not a claim about its internal React runtime. Next 14 App Router uses direct invocation of MDXRemote (React 18 declarations do not accept its Promise-returning JSX signature). React 19 RSC consumers also exercise `<MDXRemote />`. The Next 15 Pages Router React 18 and React 19 cases are intentionally separate.

Vite RSC has separate server, SSR and browser entries built with the official plugin. It is not an ordinary Vite SPA and it does not emulate RSC by calling a JSON endpoint. Its RSC stream is deserialized for SSR and for hydration. Its transport only serves a fixed local page and RSC payload; no server action dispatch is implemented. The RSC plugin is an evolving integration, so failures must be investigated rather than attributed to NMRC automatically.

## API coverage

| API | Node | Vite CSR | Vite RSC / Next App | Next Pages |
| --- | --- | --- | --- | --- |
| root + /csr MDXClient | yes | yes | yes | yes |
| MDXClientLazy | SSR | yes | yes | yes |
| hydrate | yes | yes | yes | yes |
| hydrateLazy | SSR | yes | yes | yes |
| MDXProvider | yes | yes | yes | yes |
| serialize, getFrontmatter | yes | Node fixture generator | server | getStaticProps / getServerSideProps |
| evaluate | yes | no | yes | no |
| MDXRemote direct | yes | no | yes | no |
| MDXRemote async JSX | React 19 | no | React 19 declarations | no |

`hydrateAsync` and `MDXClientAsync` are **intentionally not exercised**. This consumer suite does not modify NMRC's source unit tests or Vitest setup. The baseline results below record the locally verified scenarios.

The tests cover Markdown, frontmatter and scope, nested components, wrapper, GFM table, rehype heading IDs, recma missing-component escape, MDX exports, server-side ESM import, compile errors and evaluation errors, MDXProvider and client context, useId label/input association, counter state, lazy hydration, and server/client component integration. Browser tests run against a production build, first check SSR with JS disabled (except pure CSR), then check content and interactivity with JS enabled. Console errors and page errors fail the browser check. No error suppression is applied. Every consumer has a strict `tsconfig.package.json` declaration probe importing all five public NMRC entry points (`skipLibCheck: false`), plus its own strict application `tsconfig.json`. Application `skipLibCheck` is false except in `next15-pages-router-react18`, where Next.js declarations reference React 19-only types; the isolated package probe remains strict. The two Next.js 16 consumers use TypeScript 6.0.3 and ES2024 application libraries; other consumers retain TypeScript 5.9.3.

## Change only NMRC

```sh
npm run update-nmrc -- 3.0.0-beta.11
npm run versions
npm run validate
```

Use a published, exact version. The command changes each selected consumer's NMRC dependency and lockfile, then installs from that lockfile. It does not intentionally upgrade React, Vite, Next or the other direct dependencies. npm can change transitive dependencies required by the new NMRC version. Roll back with `npm run update-nmrc -- 3.0.0-beta.0`. A failed update is reported and returns nonzero; updates are sequential, not transactional. After a partial failure use `versions` to check which consumers changed, fix the error, and rerun. Always rebuild after an update (`validate` does this).

## Run selected consumers

```sh
npm run list
npm run setup -- node-react18 node-react19
npm run validate -- node-react18 node-react19
npm run validate -- vite-react18 vite-react19
npm run validate -- vite-rsc-react19
npm run validate -- next14-app-router next14-pages-router
npm run validate -- next15-app-router next15-pages-router-react18 next15-pages-router-react19
npm run validate -- next16-app-router next16-pages-router
```

Or select a single project for any command: `npm run validate -- next16-app-router`.

| Root command | What it does |
| --- | --- |
| setup | Install each selected consumer, respecting an existing lockfile |
| browser:install | Install Playwright Chromium (once after root install) |
| versions | Print declared and actually installed versions |
| update-nmrc | Switch all or selected consumers to an exact NMRC release |
| typecheck:all | Strict package and application typechecking |
| build:all | Production builds (Vite CSR generates serialized fixture first) |
| test:all | Test existing builds; run build:all first, or use validate |
| validate | Typecheck, build and test each selected consumer |
| fixtures:check | Check canonical fixture copies for drift |
| fixtures:sync | Explicitly refresh local fixture copies from fixtures/ |
| test:node-min | Run the two compiled Node consumers in isolated production-only installs on the active Node version |

`validate` proceeds to the next consumer after a failure and returns a failing exit code if any consumer failed. Reports are written to `reports/validate.json`, with per-project server logs and failure screenshots in `reports/<project>/`. A successful report represents only the projects selected in that invocation; running a subset replaces the summary file. Save a copy when comparing beta releases. If you need the full console log on macOS/Linux, use `npm run validate 2>&1 | tee validate.log` with `set -o pipefail`.

You can use a web project independently:

```sh
cd next15-app-router
npm install  # or npm ci if its lockfile exists
npm run typecheck
npm run build
npm run start -- --port 3000
```

For Node projects use `npm run build && npm test`. For Vite/Next development use `npm run dev`. No root-level NMRC or React installation is needed. The root browser runner is used for automated end-to-end tests, but each app can be copied out and run by itself.

## Production Node.js minimum checks

After installing and building the two Node consumers on your usual Node version, use nvm (or your preferred Node version manager):

```sh
npm run validate -- node-react18 node-react19
nvm install 22.18.0
nvm exec 22.18.0 npm run test:node-min
nvm install 24.11.0
nvm exec 24.11.0 npm run test:node-min
```

The command prints the active Node version and executable path and records the version in `reports/node-min.json`. On any other Node version it is a production-only runtime check, not a test of either exact minimum. Save the report separately after each run if retaining both exact-version results.

This copies the compiled consumer, manifest and lockfile into a fresh temporary directory, installs with `npm ci --omit=dev --engine-strict`, and runs the compiled tests on the active Node version. It does not install a framework/compiler or rebuild NMRC on the minimum Node release. Use the npm bundled with that Node release if a newer global npm is incompatible. This is a separate check of the production dependency engine boundary, not a full Next/Vite development matrix on minimum Node. With `nvm exec`, the usual shell Node version is unchanged.

## Fixtures and maintenance

`fixtures/` contains canonical source, options, components and shared test views. Standalone copies are committed inside every applicable consumer; there are no cross-project runtime imports. To change a fixture intentionally, edit the canonical copy and run `npm run fixtures:sync`. `fixtures:check` detects accidental drift. React 18 server fixture and Node ESM import extensions are adjusted by the sync script. Keep fixtures unchanged when comparing NMRC releases. The Node assertion entry and browser harness are separate because the renderer contracts differ.

The isolated declaration check can be run with `npm run typecheck:package` inside any consumer. If the full Next.js typecheck fails with errors in Next's own declarations, preserve the diagnostic and distinguish it from NMRC's declaration failures. Do not automatically add `skipLibCheck`, `@ts-ignore`, or force peer dependency installation to turn failures green. The strict probe is deliberately separate from the framework's ambient declarations.

## Baseline validation — 3.0.0-beta.0

Local results reported on 2026-12-05, before the closure cleanup:

| Check | Result |
| --- | --- |
| Isolated package declarations (`skipLibCheck: false`) | 12/12 PASS |
| Full application typecheck | 12/12 PASS |
| Production builds | 12/12 PASS |
| Runtime/browser projects | 12/12 PASS |
| Node runtime suites and browser route/mode checks | 28/28 PASS |
| Isolated production-only installs (`--omit=dev --engine-strict`) and runtime | 2/2 PASS on the active local Node version |
| Exact Node 22.18.0 and 24.11.0 checks | Not run; explicitly accepted without separate verification |

The 28 checks comprise two Node suites, two Vite CSR browser checks, two Vite RSC checks, six Next App Router checks, and sixteen Next Pages Router checks. These are suite/route-mode results, not a count of individual assertions. The installed React versions were 18.3.1 and 19.3.1; NMRC was 3.0.0-beta.0 throughout. The exact Node version of the original production-only run was not included in the supplied console log; consult the locally generated report for that value.

Phase 5H cleanup sets the Next.js 15 tracing root and Next.js 16 Turbopack root to each independent consumer directory. It persists the compiler options Next.js added at build time. No fixtures, assertions, package probes, package manifests, lockfiles or dependency versions are changed by the cleanup patch. The TypeScript 6.0.3 dependency updates for Next.js 16 were already installed locally during Phase 5B.

The cleanup is statically checked, but must be verified locally with `npm run fixtures:check` and `npm run validate` before closing Phase 5. Keep all 13 real lockfiles (root plus 12 consumers) under version control. Retain the minimal `next-env.d.ts` reference stubs for a clean checkout; Next.js can regenerate these files during builds, including references to generated `.next` types. Generated build files and reports are ignored by Git; archive validation reports separately if desired.

References:
- https://nextjs.org/docs/app/getting-started/installation
- https://nextjs.org/blog/next-15
- https://nextjs.org/support-policy
- https://github.com/vitejs/vite-plugin-react/tree/main/packages/plugin-rsc
- https://github.com/ipikuka/next-mdx-remote-client/tree/v3.0.0-beta.0
