// Isolated declaration check: no framework declarations or source-package paths.
import type { MDXComponents, MDXContent, MDXProps, MDXModule, HydrateProps, HydrateResult, MDXClientProps } from "next-mdx-remote-client";
import type { MDXComponents as CSRComponents, SerializeResult } from "next-mdx-remote-client/csr";
import type { SerializeProps, SerializeOptions } from "next-mdx-remote-client/serialize";
import type { MDXComponents as RSCComponents, MDXRemoteProps, EvaluateResult } from "next-mdx-remote-client/rsc";
import { getFrontmatter } from "next-mdx-remote-client/utils";

export const components: MDXComponents = { motion: { p: () => <p>Hello world</p> } };
export const csrComponents: CSRComponents = components;
export const rscComponents: RSCComponents = components;
export const remoteProps: MDXRemoteProps = { source: "<motion.p />", components };
export const serializeOptions: SerializeOptions = { parseFrontmatter: true };
export const serializeProps: SerializeProps = { source: "# Test", options: serializeOptions };
export const hydrateProps: HydrateProps = { compiledSource: "", components };
export const clientProps: MDXClientProps = hydrateProps;
export const title = getFrontmatter<{ title: string }>("---\ntitle: Test\n---\n# Test").frontmatter.title;
export type PublicTypes = [MDXContent, MDXProps, MDXModule, HydrateResult, SerializeResult, EvaluateResult];
