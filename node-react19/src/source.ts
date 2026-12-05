// Canonical, trusted local fixtures. Copies in each consumer are intentionally independent.
export const source = `---
title: My Article
---
export const answer = 42

# NMRC Consumer

The title is {frontmatter.title}.

hi <Test name={bar} />

<motion.p />

<Counter />

| Name | Value |
| --- | --- |
| MDX | 42 |
`;

export const malformedSource = "This is very bad syntax <GITHUB_USER>";
export const escapeSource = "hi <Missing />";
export const esmSource = `import { basename } from 'node:path'
export const value = 42

ESM: {basename('/tmp/example.mdx')}`;
export const serverSource = `Server: <ServerLabel />

<Counter />`;
export const contextSource = "<ContextLabel />";
