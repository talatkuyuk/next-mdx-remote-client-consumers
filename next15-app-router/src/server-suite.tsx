import { MDXRemote, evaluate, type MDXComponents } from "next-mdx-remote-client/rsc";
import { baseComponents, ErrorComponent } from "./components";
import { Counter } from "./counter";
import { options } from "./options";
import { source, malformedSource, esmSource, serverSource } from "./source";

async function ServerLabel() {
  return <strong>Server component works</strong>;
}

export async function ServerSuite() {
  const components: MDXComponents = { ...baseComponents, Counter };
  const props = { source, options: options(), components };
  const evaluated = await evaluate(props);
  if (evaluated.error) throw evaluated.error;
  if (evaluated.mod.answer !== 42 || evaluated.frontmatter.title !== "My Article" || evaluated.scope.bar !== "ipikuka") {
    throw new Error("evaluate metadata mismatch");
  }
  const esm = await evaluate({ source: esmSource, options: { mdxOptions: { baseUrl: "file:///nmrc-consumer.mdx" } } });
  if (esm.error) throw esm.error;
  if (esm.mod.value !== 42) throw new Error("ESM export mismatch");
  const direct = await MDXRemote(props);
  const mixed = await MDXRemote({ source: serverSource, components: { ServerLabel, Counter } });
  const error = await MDXRemote({ source: malformedSource, onError: ErrorComponent });
  return (
    <div>
      <section data-case="mdx-remote"><h2>MDXRemote (direct invocation)</h2>{direct}</section>
      <section data-case="mdx-remote-jsx"><h2>MDXRemote (async JSX)</h2><MDXRemote {...props} /></section>
      <section data-case="evaluate"><h2>evaluate</h2>{evaluated.content}<output data-testid="export-value">{String(evaluated.mod.answer)}</output></section>
      <section data-case="rsc-mixed"><h2>Server and client component</h2>{mixed}</section>
      <section data-case="esm"><h2>ESM import and export</h2>{esm.content}<output>{String(esm.mod.value)}</output></section>
      <section data-case="server-error"><h2>Compilation error</h2>{error}</section>
    </div>
  );
}
