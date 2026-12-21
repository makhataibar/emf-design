import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import {
  readdirSync,
  readFileSync,
  writeFileSync,
  appendFileSync,
  mkdtempSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";

const origin = "https://makhataibar.github.io/emf-design/";
const first = "096a81bf9e53908cfd8c1680d6ba8709e33e625f";
const marker = "emf-release.json";
const hash = (data) => createHash("sha256").update(data).digest("hex");
const site = "dist/emf-design";
const env = process.env;

function inventory(dir) {
  return Object.fromEntries(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && f.name !== marker)
      .map((f) => join(f.parentPath, f.name).slice(dir.length + 1))
      .sort()
      .map((p) => [p, hash(readFileSync(join(dir, p)))]),
  );
}
export function stage(previous, files, sha, run) {
  assert(
    previous && Object.keys(previous.files).length,
    "No verified baseline",
  );
  // Compare against every failed candidate on the files that changed in that
  // release. Editing an unrelated page cannot unlock a retry of a broken build.
  const trial = previous.blocked.length > 0;
  for (const failed of previous.blocked) {
    assert(
      Object.keys(failed).some(
        (path) => (files[path] ?? null) !== failed[path],
      ),
      "This build already failed. A relevant fix is required.",
    );
  }
  const changes = Object.fromEntries(
    [...new Set([...Object.keys(files), ...Object.keys(previous.files)])]
      .filter((path) => files[path] !== previous.files[path])
      .map((path) => [path, files[path] ?? null]),
  );
  const release = { sha, files, run, trial, blocked: [] };
  const recovery = {
    sha: previous.sha,
    files: previous.files,
    run,
    trial: false,
    blocked: [
      ...previous.blocked,
      Object.keys(changes).length ? changes : files,
    ],
  };
  return { release, recovery };
}
export function decision(html, browser, trial, current) {
  if (!current) return "stop";
  if (html === "passed" && browser === "passed") return "accept";
  return trial || [html, browser].includes("failed") ? "restore" : "stop";
}
export async function attempt(check, pause = 0) {
  const first = await check();
  if (first.code === 0) return "passed";
  await wait(pause);
  const next = await check();
  if (first.code === 1 && next.code === 1 && first.id && first.id === next.id)
    return "failed";
  if (next.code === 0 && (await check()).code === 0) return "passed";
  return "inconclusive";
}
const get = (path) =>
  fetch(origin + path, {
    redirect: "error",
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });
export async function verify(files, request = get, failed = []) {
  let result = 0;
  const paths = Object.keys(files);
  async function worker() {
    while (paths.length) {
      const name = paths.shift();
      try {
        const response = await request(name.replace(/index\.html$/, ""));
        if (
          response.ok &&
          hash(new Uint8Array(await response.arrayBuffer())) === files[name]
        )
          continue;
        console.error("Content mismatch", name, response.status);
        if (response.ok || response.status === 404) {
          failed.push(name);
          result = 1;
        } else if (!result) result = 2;
      } catch {
        if (!result) result = 2;
        console.error("Unavailable", name);
      }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  return result;
}
async function readLive() {
  const response = await get(marker + "?check=" + Date.now());
  if (response.status === 404) return null;
  assert(response.ok, "Cannot identify public revision");
  return response.json();
}
const output = (name, value) =>
  appendFileSync(env.GITHUB_OUTPUT, name + "=" + value + "\n");
const exec = (program, args, opts = {}) =>
  execFileSync(program, args, { encoding: "utf8", ...opts });
const api = (path) =>
  JSON.parse(exec("gh", ["api", "repos/makhataibar/emf-design/" + path]));
async function prepare() {
  assert.equal(env.GITHUB_RUN_ATTEMPT, "1");
  assert.equal(
    api("commits/main").sha,
    env.GITHUB_SHA,
    "A newer commit exists",
  );
  const current = await readLive();
  const sha = current?.sha ?? first;
  assert.match(sha, /^[a-f0-9]{40}$/);
  assert(
    exec("git", ["rev-list", "--first-parent", "HEAD"])
      .split("\n")
      .includes(sha),
  );
  if (current) {
    assert.match(current.run, /^\d+$/);
    const previous = api("actions/runs/" + current.run);
    assert.equal(previous.path, ".github/workflows/pages.yml");
    assert.equal(previous.head_branch, "main");
    assert.equal(previous.event, "push");
    assert.equal(previous.status, "completed");
    const recovery = current.blocked.length > 0;
    if (!recovery) assert.equal(previous.head_sha, sha);
    const jobs = api("actions/runs/" + current.run + "/jobs").jobs;
    assert(
      jobs.some(
        (j) =>
          j.name === (recovery ? "verify-recovery" : "accept") &&
          j.conclusion === "success",
      ),
      "Previous deployment unverified",
    );
  }
  const dir = mkdtempSync(join(tmpdir(), "pages-"));
  const clean = { PATH: env.PATH, HOME: dir };
  const archive = exec("git", ["archive", sha], {
    encoding: "buffer",
    maxBuffer: 32 * 1024 * 1024,
  });
  exec("tar", ["-xf", "-", "-C", dir], { input: archive, env: clean });
  exec("node", ["site/build.mjs"], { cwd: dir, env: clean });
  const old = join(dir, site);
  const files = inventory(old);
  if (current) assert.deepEqual(current.files, files);
  assert.equal(
    await verify(files),
    0,
    "Previous site does not match the recovery build",
  );
  const { release, recovery } = stage(
    current ?? { sha, files, blocked: [] },
    inventory(site),
    env.GITHUB_SHA,
    env.GITHUB_RUN_ID,
  );
  writeFileSync(join(site, marker), JSON.stringify(release));
  writeFileSync(join(old, marker), JSON.stringify(recovery));
  output("fallback", old);
  output("previous", sha);
  output("trial", String(release.trial));
  console.log("Verified fallback", sha, "candidate", release.sha);
}
function same(record) {
  return (
    record?.sha === env.EXPECTED &&
    record.run === env.GITHUB_RUN_ID &&
    Boolean(record.blocked.length) === (env.RESTORED === "true")
  );
}
export function browserArgs(record) {
  const args = ["site/live.mjs", "--live"];
  if (!record.files["en/validator/index.html"]) args.push("--baseline");
  // Only the last verified pre-chat site can be restored without this panel.
  if (record.blocked.length && record.sha === "f9f74d2381f1db0b89a6aadcbef93c7058427f87")
    args.push("--pre-chat");
  return args;
}

async function probe(kind) {
  let record;
  for (let i = 0; i < 15; i++) {
    try {
      record = await readLive();
      if (same(record)) break;
    } catch {}
    await wait(5000);
  }
  if (!same(record)) return "inconclusive";
  const state = await attempt(async () => {
    if (!same(await readLive())) return { code: 2 };
    if (kind === "html") {
      const failed = [];
      const code = await verify(
        record.files,
        (p) => get(p + "?revision=" + record.sha),
        failed,
      );
      return { code, id: failed.sort().join(",") };
    }
    const args = browserArgs(record);
    const child = spawnSync("node", args, {
      encoding: "utf8",
      timeout: 180000,
    });
    process.stdout.write(child.stdout ?? "");
    process.stderr.write(child.stderr ?? "");
    const id = child.stderr?.match(/EMF_STEP (.+)/)?.[1];
    return { code: child.status ?? 2, id };
  }, 15000);
  return same(await readLive()) ? state : "inconclusive";
}
async function main(command) {
  if (command === "prepare") return prepare();
  if (command === "decide") {
    const verdict = decision(
      env.HTML,
      env.BROWSER,
      env.TRIAL === "true",
      same(await readLive()),
    );
    output("decision", verdict);
    console.log("Live checks", env.HTML, env.BROWSER, verdict);
    if (verdict === "stop") process.exitCode = 1;
    return;
  }
  for (const kind of command === "recover" ? ["html", "browser"] : [command]) {
    const state = await probe(kind);
    output("state", state);
    console.log(kind, env.EXPECTED, state);
    if (state !== "passed") process.exitCode = 1;
  }
}
if (import.meta.main) await main(process.argv[2]);
