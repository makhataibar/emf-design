import assert from "node:assert/strict";
import test from "node:test";
import { stage, decision, verify, attempt } from "./release.mjs";

const sha = "a".repeat(40);
const files = {
  "en/checklists/index.html": "form",
  "checklist-ui.mjs": "Save",
  "en/docs/index.html": "docs",
};
const initial = { sha, files: { "en/docs/index.html": "docs" }, blocked: [] };
const staged = (prior = initial, changes = {}) =>
  stage(prior, { ...files, ...changes }, "b".repeat(40), "123");
test("a failed Save restores only the last verified build and prevents replay", async () => {
  const { release, recovery } = staged();
  assert.equal(decision("failed", "passed", false, true), "restore");
  assert.equal(recovery.sha, sha);
  assert.deepEqual(recovery.files, initial.files);
  assert.throws(() => staged(recovery));
  assert.throws(() => staged(recovery, { "en/docs/index.html": "unrelated" }));
  const fix = staged(recovery, { "checklist-ui.mjs": "fixed" });
  assert.equal(fix.release.trial, true);
  assert.equal(decision("passed", "passed", true, true), "accept");
  assert.equal(decision("inconclusive", "passed", true, true), "restore");
  assert.equal(decision("failed", "passed", true, false), "stop");
  assert.equal(decision("passed", "inconclusive", false, true), "stop");
  assert.throws(() => staged(null));
  assert.throws(() => staged({ ...initial, files: {} }));
  assert.throws(() => staged(fix.recovery, { "checklist-ui.mjs": "fixed" }));
  assert.notEqual(release.sha, recovery.sha);
});
test("repeat only a failing action and stop on inconsistent results", async () => {
  let count = 0;
  assert.equal(
    await attempt(async () => {
      count++;
      return { code: 1, id: "Save" };
    }),
    "failed",
  );
  assert.equal(count, 2);
  assert.equal(await attempt(async () => ({ code: 2 })), "inconclusive");
  assert.equal(await attempt(async () => ({ code: 0 })), "passed");
  const sequence = [{ code: 1 }, { code: 0 }, { code: 2 }];
  assert.equal(await attempt(async () => sequence.shift()), "inconclusive");
});
test("detect stale or incomplete live content", async () => {
  const { createHash } = await import("node:crypto");
  const data = {
    "index.html": createHash("sha256").update("ok").digest("hex"),
  };
  assert.equal(await verify(data, async () => new Response("ok")), 0);
  assert.equal(await verify(data, async () => new Response("bad")), 1);
  assert.equal(
    await verify(data, async () => new Response("", { status: 503 })),
    2,
  );
});

test("daily health checks switch to the old routes only after a verified baseline restore", async () => {
  const { publishedWebsite } = await import("../.github/maintenance/check.mjs");
  const { readFileSync } = await import("node:fs");
  const marker = {
    sha: "096a81bf9e53908cfd8c1680d6ba8709e33e625f",
    blocked: ["broken"],
  };
  const request = async (url) => {
    const path = new URL(url).pathname.slice("/emf-design/".length);
    if (path === "emf-release.json") return Response.json(marker);
    if (path.includes("validator") || path.includes("checklist"))
      return new Response("", { status: 404 });
    return new Response(
      readFileSync(
        "dist/emf-design/" + path + (path.endsWith("/") ? "index.html" : ""),
      ),
    );
  };
  assert.equal(await publishedWebsite(request), true);
  marker.blocked = [];
  assert.equal(await publishedWebsite(request), false);
});
test("unrelated failures and a transient mismatch cannot trigger recovery", async () => {
  const different = [
    { code: 1, id: "en" },
    { code: 1, id: "kk" },
  ];
  assert.equal(await attempt(async () => different.shift()), "inconclusive");
  const propagation = [{ code: 1, id: "old" }, { code: 0 }, { code: 0 }];
  assert.equal(await attempt(async () => propagation.shift()), "passed");
});

test("restore the pre-chat guide without relaxing checks for later releases", async () => {
  const { browserArgs } = await import("./release.mjs");
  const old = { ...initial, sha: "f9f74d2381f1db0b89a6aadcbef93c7058427f87",
    files: { "en/validator/index.html": "validator", "en/claude/index.html": "old" } };
  const { release, recovery } = stage(old, { ...old.files, "en/claude/index.html": "new" }, sha, "123");
  assert.equal(decision("passed", "failed", false, true), "restore");
  assert.deepEqual(browserArgs(release), ["site/live.mjs", "--live"]);
  assert.ok(browserArgs(recovery).includes("--pre-chat"));
  assert.ok(!browserArgs({ ...recovery, sha }).includes("--pre-chat"));
});
