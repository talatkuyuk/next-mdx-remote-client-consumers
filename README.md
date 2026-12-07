# next-mdx-remote-client-consumers

Independent integration and regression tests for [next-mdx-remote-client](https://github.com/ipikuka/next-mdx-remote-client) (NMRC).

The suite contains 12 standalone consumer applications covering React 18 and React 19, Node.js, Vite, Vite RSC, and Next.js 14–16. It tests the published npm package rather than the library source tree or a linked local build. The same fixtures and assertions can be used to validate different NMRC releases.

All consumers currently pin NMRC `3.0.0`. The repository is public, but its npm manifests use `private: true` to prevent accidental publication.

## Quick start (macOS / Linux)

Use a current Node.js 24 LTS patch (or a current supported 22/26 release) for the complete framework matrix. The NMRC production-only Node runtime is checked separately; exact minimum-version checks are optional and must be explicitly run to claim verification.

```sh
git clone https://github.com/talatkuyuk/next-mdx-remote-client-consumers.git
cd next-mdx-remote-client-consumers
npm ci
npm run setup
npm run browser:install
npm run fixtures:check
npm run versions
npm run validate
```

On Linux, if Chromium's system dependencies are missing, use `npx playwright install --with-deps chromium` instead of `npm run browser:install`.

`npm ci` at the root installs only the browser test runner. `setup` installs each of the 12 consumers independently with `npm ci` when a lockfile exists, or `npm install` otherwise. Keep the root lockfile and all 12 consumer lockfiles under version control for reproducibility. No npm workspaces, links, aliases to NMRC sources, `--force`, or `--legacy-peer-deps` are used. React, framework and NMRC direct dependency versions are pinned exactly.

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

`hydrateAsync` and `MDXClientAsync` are **intentionally not exercised**. This consumer suite does not modify NMRC's source unit tests or Vitest setup. This is an integration suite rather than an exhaustive test of every NMRC option.

The tests cover Markdown, frontmatter and scope, nested components, wrapper, GFM table, rehype heading IDs, recma missing-component escape, MDX exports, server-side ESM import, compile errors and evaluation errors, MDXProvider and client context, useId label/input association, counter state, lazy hydration, and server/client component integration. Browser tests run against a production build, first check SSR with JS disabled (except pure CSR), then check content and interactivity with JS enabled. Console errors and page errors fail the browser check. No error suppression is applied. Every consumer has a strict `tsconfig.package.json` declaration probe importing all five public NMRC entry points (`skipLibCheck: false`), plus its own strict application `tsconfig.json`. Application `skipLibCheck` is false except in `next15-pages-router-react18`, where Next.js declarations reference React 19-only types; the isolated package probe remains strict. The two Next.js 16 consumers use TypeScript 6.0.3 and ES2024 application libraries; other consumers retain TypeScript 5.9.3.

## Change only NMRC

```sh
npm run update-nmrc -- 3.0.0-rc.1
npm run versions
npm run validate
```

The example switches to the published v3 release candidate. Use any compatible, published, exact version (not a dist-tag or version range). The command changes each selected consumer's NMRC dependency and lockfile, then installs from that lockfile. It does not intentionally upgrade React, Vite, Next or the other direct dependencies. npm can change transitive dependencies required by the new NMRC version. Return to the stable version with `npm run update-nmrc -- 3.0.0`. To update only specific consumers, append their names after the version. A failed update is reported and returns nonzero; updates are sequential, not transactional. After a partial failure use `versions` to check which consumers changed, fix the error, and rerun. Always rebuild after an update (`validate` does this).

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

`validate` proceeds to the next consumer after a failure and returns a failing exit code if any consumer failed. Reports are written to `reports/validate.json`, with per-project server logs and failure screenshots in `reports/<project>/`. A successful report represents only the projects selected in that invocation; running a subset replaces the summary file. Save a local copy if comparing releases. Reports and generated files are not committed. If you need the full console log on macOS/Linux, enable `set -o pipefail` before running `npm run validate 2>&1 | tee validate.log` so validation failures still produce a nonzero exit code.

You can use a web project independently:

```sh
cd next15-app-router
npm ci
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

## Validation scope

A complete run includes strict package declaration checks, application typechecks, production builds and runtime tests for all 12 consumers. The 28 runtime checks consist of two Node suites, two Vite CSR checks, two Vite RSC checks, six Next App Router checks and sixteen Next Pages Router checks. These are suite or route-mode checks, not individual assertions.

The exact Node.js minimum-version checks are separate from the framework matrix. Run them explicitly before reporting support at either exact engine boundary.

## GitHub Actions

The validation workflow checks fixture consistency on pushes to `main` and pull requests. It does not install application dependencies for these lightweight checks.

To run the full consumer suite on Linux, open **Actions → Consumer validation → Run workflow**. The manually triggered job uses Node.js 24, installs the locked dependencies and Playwright Chromium with its system dependencies, then runs the same validation command used locally. It does not publish validation reports or packages.

## Contributing

- Keep all consumers independently installable, with exact dependency versions and their own lockfiles.
- Preserve fixture and assertion parity across compatible renderers. Run `npm run fixtures:check` after changes.
- Keep the declaration probes strict and investigate framework-specific failures separately from NMRC failures.
- Retain the tracked `next-env.d.ts` reference stubs; Next.js may regenerate them during builds.
- Do not commit generated builds, reports, local credentials or dependency directories.
- Include the selected consumer, Node.js version, installed dependency versions and relevant error output when reporting failures. Reproduce against the pinned dependencies before changing the test matrix.

## References

- [next-mdx-remote-client](https://github.com/ipikuka/next-mdx-remote-client)
- [Next.js installation](https://nextjs.org/docs/app/getting-started/installation)
- [Next.js 15](https://nextjs.org/blog/next-15)
- [Next.js support policy](https://nextjs.org/support-policy)
- [Vite RSC plugin](https://github.com/vitejs/vite-plugin-react/tree/main/packages/plugin-rsc)

## License

This repository is licensed under the Mozilla Public License 2.0. See [LICENSE](LICENSE).
