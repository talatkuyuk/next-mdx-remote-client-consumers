import { writeFile } from "node:fs/promises";
import { prepare } from "./prepare";
await writeFile(new URL("./generated.json", import.meta.url), JSON.stringify(await prepare(), null, 2));
