import type { ReactNode } from "react";
import { createFromReadableStream } from "@vitejs/plugin-rsc/browser";
import { hydrateRoot } from "react-dom/client";
async function main() {
  const response = await fetch("/.rsc");
  if (!response.ok || !response.body) throw new Error(`RSC fetch failed: ${response.status}`);
  const root = await createFromReadableStream<ReactNode>(response.body);
  hydrateRoot(document, root);
}
void main();
