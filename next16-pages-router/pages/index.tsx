import type { GetStaticProps } from "next";
import { ClientSuite } from "../src/client-suite";
import type { FixtureData } from "../src/prepare";

export const getStaticProps: GetStaticProps<{ data: FixtureData }> = async () => {
  // Server-only dependency must not enter the browser bundle.
  const { prepare } = await import("../src/prepare");
  return { props: { data: await prepare() } };
};
export default function Page({ data }: { data: FixtureData }) {
  return <ClientSuite data={data} />;
}
