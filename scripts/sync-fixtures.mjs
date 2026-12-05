import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url));
const projects = JSON.parse(readFileSync(join(root, "projects.json"), "utf8"));
const check = process.argv.includes("--check");
let changed = 0;
for (const p of projects) {
  const files = ["source.ts", "options.ts", "components.tsx", "counter.tsx", "prepare.ts", "public-types.tsx"];
  if (p.kind !== "node") files.push("client-suite.tsx");
  if (["rsc", "app"].includes(p.kind)) files.push("server-suite.tsx");
  for (const file of files) {
    let text = readFileSync(join(root, "fixtures", file), "utf8");
    if (p.react === 18 && file === "server-suite.tsx") {
      text = text.replace("async function ServerLabel()", "function ServerLabel()");
      text = text.replace(/<section data-case="mdx-remote-jsx">.*?<\/section>/, "");
    }
    if (p.kind === "node") text = text.replace(/from "(\.\/[^".]+)"/g, 'from "$1.js"');
    const target = join(root, p.name, "src", file);
    if (readFileSync(target, "utf8") !== text) {
      changed++;
      console.log(`${check ? "DRIFT" : "UPDATE"} ${p.name}/src/${file}`);
      if (!check) writeFileSync(target, text);
    }
  }
}
console.log(`${changed} fixture copies ${check ? "differ" : "updated"}.`);
if (check && changed) process.exitCode = 1;
