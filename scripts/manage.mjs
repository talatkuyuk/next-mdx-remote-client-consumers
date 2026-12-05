import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, cpSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";

const root = fileURLToPath(new URL("../", import.meta.url));
const projects = JSON.parse(readFileSync(join(root, "projects.json"), "utf8"));
const packageName = "next-mdx-remote-client";
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const [command, ...args] = process.argv.slice(2);
const version = command === "update" ? args.shift() : undefined;
// Exact version only: no mutable dist-tag, range, URL or shell interpolation.
if (command === "update" && !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.test(version ?? "")) {
  throw new Error("Usage: npm run update-nmrc -- 3.0.0-beta.11 [project ...]");
}
const allowed = ["setup", "update", "versions", "typecheck", "build", "test", "validate", "list", "node-min"];
if (!allowed.includes(command)) throw new Error(`Unknown command: ${command}`);
for (const name of args) if (!projects.some(p => p.name === name)) throw new Error(`Unknown project: ${name}`);
let selected = args.length ? projects.filter(p => args.includes(p.name)) : projects;
if (command === "node-min") {
  if (args.length && selected.some(p => p.kind !== "node")) throw new Error("node-min is only for Node consumers");
  selected = selected.filter(p => p.kind === "node");
  console.log(`Active Node.js: ${process.version} (${process.execPath})`);
  const minimumVersions = ["v22.18.0", "v24.11.0"];
  if (!minimumVersions.includes(process.version)) {
    console.log("Production-only runtime check; not an exact minimum-version check.");
  } else {
    console.log(`Exact minimum-version runtime check: ${process.version}`);
  }
}
function json(path) { return JSON.parse(readFileSync(path, "utf8")); }
function run(cwd, ...args) {
  console.log(`> [${cwd}] npm ${args.join(" ")}`);
  const result = spawnSync(npm, args, { cwd, stdio: "inherit", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`npm ${args.join(" ")} failed (exit ${result.status ?? result.signal})`);
}
function installed(cwd, name) {
  const path = join(cwd, "node_modules", ...name.split("/"), "package.json");
  return existsSync(path) ? json(path).version : null;
}
function assertInstalled(p, cwd) {
  const manifest = json(join(cwd, "package.json"));
  for (const [name, expected] of Object.entries({ ...manifest.dependencies, ...manifest.devDependencies })) {
    const actual = installed(cwd, name);
    if (actual !== expected) throw new Error(`${name}: expected ${expected}, found ${actual ?? "not installed"}; run setup`);
  }
  if (installed(cwd, "react") !== p.reactVersion || installed(cwd, "react-dom") !== p.reactVersion) {
    throw new Error("React version drift from the consumer matrix");
  }
}
function versions(p, cwd) {
  const manifest = json(join(cwd, "package.json"));
  const packages = [packageName, "react", "react-dom", "@types/react", "@types/react-dom", "typescript", "next", "vite", "@vitejs/plugin-rsc"];
  console.log(p.name, Object.fromEntries(packages.filter(name => manifest.dependencies[name] || manifest.devDependencies[name]).map(name => [name, { declared: manifest.dependencies[name] ?? manifest.devDependencies[name], installed: installed(cwd, name) }])));
}
function setup(cwd) {
  // Preserve the existing lockfile; create it only on first install.
  run(cwd, existsSync(join(cwd, "package-lock.json")) ? "ci" : "install");
}
function update(cwd) {
  // Only the selected package changes in the manifest. npm can resolve necessary transitive changes.
  // Separate resolution from clean installation, as in the NMRC source validation.
  run(cwd, "install", "--save-exact", "--package-lock-only", "--ignore-scripts", `${packageName}@${version}`);
  run(cwd, "ci");
  if (installed(cwd, packageName) !== version) throw new Error("Requested NMRC version was not installed");
}
if (command === "list") {
  for (const p of selected) console.log(`${p.name}\tReact ${p.reactVersion}\t${p.kind}`);
} else {
  const results = [];
  for (const p of selected) {
    const cwd = join(root, p.name);
    const reportDir = join(root, "reports", p.name);
    const started = Date.now();
    console.log(`\n===== ${p.name} | ${command} =====`);
    let stage = command;
    try {
      if (command === "setup") { setup(cwd); assertInstalled(p, cwd); }
      else if (command === "update") { update(cwd); assertInstalled(p, cwd); }
      else if (command === "versions") { versions(p, cwd); }
      else {
        assertInstalled(p, cwd);
        if (command === "node-min") {
          // Exercise the already-built consumer with only production dependencies in a fresh directory.
          stage = "node-runtime";
          const isolated = mkdtempSync(join(tmpdir(), "nmrc-runtime-"));
          try {
            for (const file of ["package.json", "package-lock.json", ".build"]) {
              cpSync(join(cwd, file), join(isolated, file), { recursive: true });
            }
            run(isolated, "ci", "--omit=dev", "--engine-strict");
            if (installed(isolated, "typescript")) throw new Error("Development compiler present in runtime-only consumer");
            run(isolated, "test");
          } finally { rmSync(isolated, { recursive: true, force: true }); }
        } else {
          if (["typecheck", "validate"].includes(command)) { stage = "typecheck"; run(cwd, "run", "typecheck"); }
          if (["build", "validate"].includes(command)) { stage = "build"; run(cwd, "run", "build"); }
          if (["test", "validate"].includes(command)) {
            stage = "test";
            if (p.kind === "node") run(cwd, "test");
            else { const { browserTest } = await import("./browser.mjs"); await browserTest(p, cwd, reportDir); }
          }
        }
      }
      results.push({ project: p.name, status: "PASS", seconds: (Date.now() - started) / 1000, nmrc: installed(cwd, packageName), react: installed(cwd, "react") });
    } catch (error) {
      console.error(`${p.name} failed at ${stage}:`, error);
      results.push({ project: p.name, status: "FAIL", stage, error: String(error), seconds: (Date.now() - started) / 1000 });
    }
  }
  console.table(results);
  if (command !== "versions") {
    mkdirSync(join(root, "reports"), { recursive: true });
    writeFileSync(join(root, "reports", `${command}.json`), JSON.stringify({ date: new Date().toISOString(), node: process.version, results }, null, 2) + "\n");
  }
  if (results.some(r => r.status === "FAIL")) process.exitCode = 1;
}
