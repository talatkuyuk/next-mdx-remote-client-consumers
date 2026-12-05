import { ClientSuite } from "../src/client-suite";
import { ServerSuite } from "../src/server-suite";
import { prepare } from "../src/prepare";
export const dynamic = "force-dynamic";
export default async function Page() {
  const data = await prepare();
  const server = await ServerSuite();
  return <>{server}<ClientSuite data={data} /></>;
}
