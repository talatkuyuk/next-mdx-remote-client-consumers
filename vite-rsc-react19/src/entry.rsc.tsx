import { renderToReadableStream } from "@vitejs/plugin-rsc/rsc/server";
import { ServerSuite } from "./server-suite";
import { ClientSuite } from "./client-suite";
import { prepare } from "./prepare";

// Local-only RSC transport: no server actions or arbitrary module dispatch.
export default async function handler(request: Request): Promise<Response> {
  const path = new URL(request.url).pathname;
  if (request.method !== "GET" || (path !== "/" && path !== "/.rsc")) {
    return new Response("Not found", { status: 404 });
  }
  const data = await prepare();
  const server = await ServerSuite();
  const root = <html lang="en"><head><meta charSet="utf-8" /><link rel="icon" href="data:," /><title>NMRC Vite RSC</title></head><body>{server}<ClientSuite data={data} /></body></html>;
  const stream = renderToReadableStream(root);
  if (path === "/.rsc") return new Response(stream, { headers: { "Content-Type": "text/x-component; charset=utf-8" } });
  const ssr = await import.meta.viteRsc.loadModule<typeof import("./entry.ssr")>("ssr", "index");
  return new Response(await ssr.handleSsr(stream), { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
if (import.meta.hot) import.meta.hot.accept();
