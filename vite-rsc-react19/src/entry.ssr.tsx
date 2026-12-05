import type { ReactNode } from "react";
import { createFromReadableStream, getClientEntryUrl } from "@vitejs/plugin-rsc/ssr";
import { renderToReadableStream } from "react-dom/server.edge";

export async function handleSsr(stream: ReadableStream<Uint8Array>) {
  const root = await createFromReadableStream<ReactNode>(stream);
  return renderToReadableStream(root, { bootstrapModules: [getClientEntryUrl()] });
}
