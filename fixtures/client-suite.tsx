"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { MDXProvider, MDXClient as RootMDXClient } from "next-mdx-remote-client";
import { MDXClient, MDXClientLazy, hydrate, hydrateLazy, type MDXComponents } from "next-mdx-remote-client/csr";
import { baseComponents, ErrorComponent } from "./components";
import { Counter } from "./counter";
import type { Compiled, FixtureData } from "./prepare";

const components: MDXComponents = { ...baseComponents, Counter };
const LabelContext = createContext("missing context");
function ContextLabel() {
  return <span>{useContext(LabelContext)}</span>;
}
function HydrateView({ data }: { data: Compiled }) {
  const { content, mod, error } = hydrate({ ...data, components });
  if (error) throw error;
  return <>{content}<output data-testid="export-value">{String(mod.answer)}</output></>;
}
function LazyView({ data }: { data: Compiled }) {
  const { content, mod, error } = hydrateLazy({ ...data, components });
  if (error) throw error;
  return <>{content}<output data-testid="export-value" suppressHydrationWarning>{String(mod.answer ?? "")}</output></>;
}
export function ClientSuite({ data }: { data: FixtureData }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <main>
      <p data-testid="client-ready">{mounted ? "ready" : "server"}</p>
      <section data-case="mdx-client"><h2>MDXClient</h2><MDXClient {...data.main} components={components} /></section>
      <section data-case="root-client"><h2>Root export</h2><RootMDXClient {...data.main} components={components} /></section>
      <section data-case="hydrate"><h2>hydrate</h2><HydrateView data={data.main} /></section>
      <section data-case="mdx-client-lazy"><h2>MDXClientLazy</h2><MDXClientLazy {...data.main} components={components} /></section>
      <section data-case="hydrate-lazy"><h2>hydrateLazy</h2><LazyView data={data.main} /></section>
      <section data-case="provider"><h2>MDXProvider + React context</h2>
        <LabelContext.Provider value="Context works">
          <MDXProvider components={{ ContextLabel }}><MDXClient {...data.context} /></MDXProvider>
        </LabelContext.Provider>
      </section>
      <section data-case="escaped"><h2>recma plugin</h2><MDXClient {...data.escaped} /></section>
      <section data-case="client-error"><h2>Evaluation error</h2>
        <MDXClient compiledSource="const = ;" onError={ErrorComponent} />
      </section>
    </main>
  );
}
