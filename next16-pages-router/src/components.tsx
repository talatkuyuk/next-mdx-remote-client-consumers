import type { MDXComponents } from "next-mdx-remote-client/csr";
import type { ReactNode } from "react";

export function Test({ name }: { name: string }) {
  return <strong>{name}</strong>;
}
export function Nested() {
  return <p data-testid="nested">Hello world</p>;
}
export function Wrapper({ children }: { children?: ReactNode }) {
  return <div data-testid="mdx-wrapper">{children}</div>;
}
export function ErrorComponent({ error }: { error: Error }) {
  return <div data-testid="mdx-error">{error.message}</div>;
}

// Deliberately type-check nested component names through the published declaration.
export const baseComponents: MDXComponents = {
  Test,
  motion: { p: Nested },
  wrapper: Wrapper,
};
