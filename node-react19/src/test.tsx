import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import { renderToStaticMarkup, renderToPipeableStream } from "react-dom/server";
import type { ReactElement } from "react";
import { MDXClient as RootMDXClient, MDXProvider } from "next-mdx-remote-client";
import { hydrate, hydrateLazy, MDXClient, MDXClientLazy, type MDXComponents } from "next-mdx-remote-client/csr";
import { evaluate, MDXRemote } from "next-mdx-remote-client/rsc";
import { prepare } from "./prepare.js";
import { baseComponents, ErrorComponent } from "./components.js";
import { Counter } from "./counter.js";
import { source, malformedSource, esmSource } from "./source.js";
import { options } from "./options.js";

const components: MDXComponents = { ...baseComponents, Counter };
const data = await prepare();
function assertMarkup(element: ReactElement) {
  const html = renderToStaticMarkup(element);
  for (const fragment of ['id="nmrc-consumer"', "NMRC Consumer", "My Article", "<strong>ipikuka</strong>", "Hello world", "Count: 0", "<table>", 'data-testid="mdx-wrapper"']) {
    assert.ok(html.includes(fragment), `Missing ${fragment} in ${html}`);
  }
  const id = html.match(/<input[^>]*id="([^"]+)"/)?.[1];
  assert.ok(id && html.includes(`for="${id}"`), "useId label/input must match");
}
const hydrated = hydrate({ ...data.main, components });
assert.ifError(hydrated.error);
assert.equal(hydrated.mod.answer, 42);
assertMarkup(hydrated.content);
assertMarkup(<MDXClient {...data.main} components={components} />);
assertMarkup(<RootMDXClient {...data.main} components={components} />);
assertMarkup(<MDXClientLazy {...data.main} components={components} />);
function Lazy() { return hydrateLazy({ ...data.main, components }).content; }
assertMarkup(<Lazy />);
assert.match(renderToStaticMarkup(<MDXProvider components={{ ContextLabel: () => <span>Provider works</span> }}><MDXClient {...data.context} /></MDXProvider>), /Provider works/);
assert.match(renderToStaticMarkup(<MDXClient {...data.escaped} />), /hi /);
assert.match(renderToStaticMarkup(<MDXClient compiledSource="const = ;" onError={ErrorComponent} />), /data-testid="mdx-error"/);
const result = await evaluate({ source, options: options(), components });
assert.ifError(result.error);
assert.equal(result.mod.answer, 42);
assert.equal(result.frontmatter.title, "My Article");
assert.equal(result.scope.bar, "ipikuka");
assertMarkup(result.content);
assertMarkup(await MDXRemote({ source, options: options(), components }));
assert.match(renderToStaticMarkup(await MDXRemote({ source: malformedSource, onError: ErrorComponent })), /GITHUB_USER/);
await assert.rejects(MDXRemote({ source: malformedSource }), /GITHUB_USER/);
const esm = await evaluate({ source: esmSource, options: { mdxOptions: { baseUrl: "file:///nmrc-consumer.mdx" } } });
assert.ifError(esm.error);
assert.equal(esm.mod.value, 42);
assert.match(renderToStaticMarkup(esm.content), /ESM: example.mdx/);
// Async JSX is a React 19 renderer contract; direct invocation above is common.
const html = await new Promise<string>((resolve, reject) => {
  const out = new PassThrough();
  out.setEncoding("utf8");
  let text = "";
  out.on("data", chunk => { text += chunk; });
  out.on("end", () => resolve(text));
  out.on("error", reject);
  const stream = renderToPipeableStream(<MDXRemote source={source} options={options()} components={components} />, {
    onAllReady() { stream.pipe(out); },
    onError(error) { reject(error); },
  });
});
assert.match(html, /NMRC Consumer/);
assert.match(html, /<strong>ipikuka<\/strong>/);

console.log("Node consumer assertions passed.");
