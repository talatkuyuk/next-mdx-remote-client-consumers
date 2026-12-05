import { serialize, type SerializeResult } from "next-mdx-remote-client/serialize";
import { getFrontmatter } from "next-mdx-remote-client/utils";
import recmaEscape from "recma-mdx-escape-missing-components";
import { options } from "./options.js";
import { source, malformedSource, escapeSource, contextSource } from "./source.js";

export type Compiled = Extract<SerializeResult, { compiledSource: string }>;
export type FixtureData = { main: Compiled; escaped: Compiled; context: Compiled };

function requireCompiled(result: SerializeResult): Compiled {
  if ("error" in result) throw new Error(result.error.message);
  return result;
}

export async function prepare(): Promise<FixtureData> {
  const { frontmatter, strippedSource } = getFrontmatter(source);
  if (frontmatter.title !== "My Article" || strippedSource.includes("title: My Article")) {
    throw new Error("getFrontmatter returned unexpected data");
  }
  const main = requireCompiled(await serialize({ source, options: { ...options(), disableImports: true } }));
  if (main.frontmatter.title !== "My Article" || main.scope.bar !== "ipikuka") {
    throw new Error("serialize returned unexpected frontmatter or scope");
  }
  const invalid = await serialize({ source: malformedSource });
  if (!("error" in invalid) || !invalid.error.message.includes("GITHUB_USER")) {
    throw new Error("Expected a formatted MDX compilation error");
  }
  const escaped = requireCompiled(await serialize({
    source: escapeSource,
    options: { disableImports: true, mdxOptions: { recmaPlugins: [recmaEscape] } },
  }));
  const context = requireCompiled(await serialize({ source: contextSource, options: { disableImports: true } }));
  return { main, escaped, context };
}
