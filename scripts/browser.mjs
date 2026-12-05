import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { createWriteStream } from "node:fs";
import { mkdir as mkdirAsync } from "node:fs/promises";
import { join } from "node:path";
import { chromium, expect } from "@playwright/test";

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
async function freePort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  try {
    // Kill npm and its server descendants, not unrelated processes.
    if (process.platform === "win32") child.kill();
    else process.kill(-child.pid, "SIGTERM");
  } catch (error) { if (error.code !== "ESRCH") throw error; }
}
async function waitForServer(child, url, errors) {
  const until = Date.now() + 90_000;
  while (Date.now() < until) {
    if (errors.length || child.exitCode !== null || child.signalCode !== null) {
      throw new Error(`Production server exited: ${errors.join("; ")} (code ${child.exitCode})`);
    }
    try {
      // A 500 still means the server started; the browser will report the real response failure.
      await fetch(url, { signal: AbortSignal.timeout(3000) });
      return;
    } catch { await delay(500); }
  }
  throw new Error(`Server did not respond at ${url}`);
}
const mainCases = ["mdx-client", "root-client", "hydrate", "mdx-client-lazy", "hydrate-lazy"];
function cases(project) {
  return [
    ...mainCases,
    ...(["app", "rsc"].includes(project.kind) ? ["mdx-remote", "evaluate", ...(project.react === 19 ? ["mdx-remote-jsx"] : [])] : []),
  ];
}
async function checkMarkup(page, project, interactive) {
  for (const name of cases(project)) {
    const section = page.locator(`[data-case="${name}"]`);
    const wrapper = section.getByTestId("mdx-wrapper");
    await expect(wrapper.getByRole("heading", { name: "NMRC Consumer", exact: true })).toHaveAttribute("id", "nmrc-consumer");
    await expect(wrapper.getByText("The title is My Article.", { exact: true })).toBeVisible();
    await expect(wrapper.locator("strong")).toHaveText("ipikuka");
    await expect(wrapper.getByTestId("nested")).toHaveText("Hello world");
    await expect(wrapper.getByRole("cell", { name: "MDX", exact: true })).toBeVisible();
    await expect(wrapper.getByRole("cell", { name: "42", exact: true })).toBeVisible();
    const input = wrapper.getByRole("textbox", { name: "Counter input" });
    await expect(input).toHaveValue("MDX");
    const id = await input.getAttribute("id");
    if (!id) throw new Error(`${name}: missing useId value`);
    await expect(wrapper.locator("label")).toHaveAttribute("for", id);
    const button = wrapper.getByRole("button", { name: "Count: 0", exact: true });
    await expect(button).toBeVisible();
    if (interactive) {
      await button.click();
      await expect(wrapper.getByRole("button", { name: "Count: 1", exact: true })).toBeVisible();
    }
  }
  for (const name of ["hydrate", "hydrate-lazy"]) {
    await expect(page.locator(`[data-case="${name}"]`).getByTestId("export-value")).toHaveText("42");
  }
  await expect(page.locator('[data-case="provider"]').getByText("Context works", { exact: true })).toBeVisible();
  await expect(page.locator('[data-case="escaped"] p')).toHaveText("hi");
  await expect(page.locator('[data-case="client-error"]').getByTestId("mdx-error")).not.toBeEmpty();
  if (["app", "rsc"].includes(project.kind)) {
    await expect(page.locator('[data-case="evaluate"]').getByTestId("export-value")).toHaveText("42");
    await expect(page.locator('[data-case="esm"]')).toContainText("ESM: example.mdx");
    await expect(page.locator('[data-case="esm"] output')).toHaveText("42");
    await expect(page.locator('[data-case="server-error"]').getByTestId("mdx-error")).toContainText("GITHUB_USER");
    const mixed = page.locator('[data-case="rsc-mixed"]');
    await expect(mixed).toContainText("Server component works");
    if (interactive) {
      await mixed.getByRole("button", { name: "Count: 0", exact: true }).click();
      await expect(mixed.getByRole("button", { name: "Count: 1", exact: true })).toBeVisible();
    }
  }
}
async function openPage(browser, url, project, javascript, reportDir, label) {
  const context = await browser.newContext({ javaScriptEnabled: javascript });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(String(error.stack || error)));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  try {
    const response = await page.goto(url, { waitUntil: "load", timeout: 90_000 });
    if (!response?.ok()) throw new Error(`HTTP ${response?.status()} at ${url}`);
    if (javascript) await expect(page.getByTestId("client-ready")).toHaveText("ready", { timeout: 30_000 });
    // SSR check runs with JS completely disabled, proving server output independently of hydration.
    await checkMarkup(page, project, javascript);
    if (javascript && project.kind === "rsc") {
      const response = await context.request.get(new URL("/.rsc", url).href);
      if (!response.ok() || !response.headers()["content-type"]?.includes("text/x-component")) {
        throw new Error("Vite RSC transport did not return an RSC stream");
      }
    }
    if (errors.length) throw new Error(`Browser errors:\n${errors.join("\n")}`);
    console.log(`PASS ${project.name} ${label} (${javascript ? "browser" : "SSR without JavaScript"})`);
  } catch (error) {
    await page.screenshot({ path: join(reportDir, `${label}-${javascript ? "browser" : "ssr"}.png`), fullPage: true }).catch(() => {});
    if (errors.length) console.error(errors.join("\n"));
    throw error;
  } finally { await context.close(); }
}
export async function browserTest(project, cwd, reportDir) {
  await mkdirAsync(reportDir, { recursive: true });
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  const log = createWriteStream(join(reportDir, "server.log"));
  const child = spawn(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "start", "--", "--port", String(port)], {
    cwd, detached: process.platform !== "win32", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" }, stdio: ["ignore", "pipe", "pipe"],
  });
  const errors = [];
  child.on("error", error => errors.push(String(error)));
  child.stdout.pipe(log, { end: false });
  child.stderr.pipe(log, { end: false });
  let browser;
  const cleanup = () => stop(child);
  process.once("SIGINT", cleanup);
  process.once("SIGTERM", cleanup);
  try {
    await waitForServer(child, url, errors);
    browser = await chromium.launch();
    for (const route of project.routes) {
      const label = route === "/" ? "index" : route.slice(1);
      if (project.kind !== "vite") await openPage(browser, url + route, project, false, reportDir, label);
      await openPage(browser, url + route, project, true, reportDir, label);
    }
  } finally {
    try { await browser?.close(); } finally {
      stop(child);
      // Bound shutdown so a hung framework cannot block the remaining matrix.
      await Promise.race([new Promise(resolve => { if (child.exitCode !== null || child.signalCode !== null) resolve(); else child.once("close", resolve); }), delay(3000)]);
      if (child.exitCode === null && child.signalCode === null && child.pid && process.platform !== "win32") {
        try { process.kill(-child.pid, "SIGKILL"); } catch (error) { if (error.code !== "ESRCH") throw error; }
      }
      log.end();
      process.removeListener("SIGINT", cleanup);
      process.removeListener("SIGTERM", cleanup);
    }
  }
}
