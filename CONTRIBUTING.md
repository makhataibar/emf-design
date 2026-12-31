# Building EMF Design

Use Node 24, npm, Bash, jq, zip and unzip. Run these commands from the repository root.

```sh
npm ci --prefix worker
npm test
```

Submit the `claude/` folder to the Claude Directory. Edit the source files at
the repository root, then run `npm run sync:claude` and commit the generated
folder alongside the source changes. The sync copies only the approved files.
For the Claude Directory it wraps each skill’s CSS token sheet in a fenced
Markdown example and updates the links. Keep the original CSS in `skills/`
for ChatGPT and the Worker.
Review unexpected files manually. Tests check the folder against the source
and ZIP without overwriting it. Run `claude plugin validate ./claude` before release.

The portable Claude bundle is
`dist/claude/emf-design.zip`. The ChatGPT submission is
`dist/submission/emf-design-<version>.zip`. The Worker build is
`worker/dist/index.js`. Tests do not deploy or submit anything.

Keep the six skill folders self-contained. The Worker uses the public token
sheet in `skills/tokens/references/variables.css`. Keep copies in sync.
Use fictional examples only. Never add account credentials, internal design
links, project screenshots or private source history.

For release checks, extract the Claude ZIP into an empty folder and run
`claude plugin validate` on it. Check the live read-only tools with
`EMF_URL=https://emf-design-mcp.makhataibar.workers.dev/mcp node --test worker/test.mjs`.
Verify the public policy pages and pinned video without signing in before
submitting a new version. Keep the ownership challenge in Worker settings.

The MIT notices preserve attribution for material from the EMF Design
contributors. The root license covers use of the packaged plugin.

## Automated checks and stable GitHub releases

Pull requests and pushes to `main` build both packages with Node 24, run
the Worker and package tests, validate both Claude manifests, and install
the six skills in a temporary profile. Run `npm test` and
`bash scripts/check-claude.sh` locally after installing the Worker dependencies.
The hosted runner uses the Claude Code version locked in `tools/claude`. The release tests use a local Git
repository and a simulated GitHub CLI. They do not publish anything.

### Prepare one platform

- Claude Code — Update `.claude-plugin/plugin.json`, the catalog entry in
  `.claude-plugin/marketplace.json` and the pinned tag in [INSTALL.md](INSTALL.md).
  Run `npm run sync:claude` and commit the generated changes.
- ChatGPT — Set the package version in `distribution/submission/version.json`.
  Review the listing and reviewer demo. The Worker version is independent.

### Release permissions

Everyone must use a pull request and pass the required GitHub Actions
`test` job before merging into `main`. Only the owner can merge without
independent approval, including when a contributor opened the PR. Other
people merging a PR need one independent approval. New commits invalidate
stale approvals.

Only the owner may create stable tags. During a release freeze, even the
owner must wait until the workflow changes merge and pass tests on `main`.
Verify the creation rule before tagging. Keep the separate rules that block
tag updates and deletion for everyone. Write access still allows manual
release management. Never publish manually to bypass a freeze.

### Publish a tested commit

After the change lands on main and checks pass, choose **one** example tag
below and replace the version with the new stable version. Run from a clean
checkout. Pushing the tag authorizes immediate public GitHub publication.

```sh
git fetch origin main --tags
tag=claude-v1.0.1    # or chatgpt-v1.1.1 for the ChatGPT ZIP
git tag "$tag" origin/main
git push origin "refs/tags/$tag"
```

The workflow retests the tagged commit and checks its ancestry and version.
Only the publish job receives write access. It creates a draft and checks
the uploaded ZIP and SHA256SUMS against the tested artifact. It rechecks the
draft asset IDs, publishes, confirms immutability and verifies both downloads
again. From the download directory run `shasum -a 256 -c SHA256SUMS`.

### Recover from a failed release

1. Check the Actions log, remote tag commit and GitHub Releases, including
   drafts. If the publish request timed out, confirm its outcome before retrying.
2. If an upload stopped or verification failed, leave the draft unpublished.
   Record the run URL, asset IDs and expected digest. Investigate mismatches.
   The workflow refuses to overwrite drafts or published releases.
3. For a transient failure, the owner can discard the confirmed failed draft
   only, keeping the original tag. Rerun the failed job on the original run
   if the tag and tested artifact are intact. Never move or recreate the tag.
4. If the release is already public, verify the downloads independently.
   Report any mismatch and publish corrections under a new version through
   the normal review process. Use a new version for code changes or expired
   artifacts. Immutable releases protect future assets, not older downloads.

The workflow does not deploy the Worker, submit packages to directories
or monitor reviews.

## Dependency updates

Dependabot checks the Worker, Claude validation CLI and GitHub Actions
monthly. Security alerts and fix PRs run separately. Keep action references
pinned to full commits. The owner reviews workflow and policy changes.
The owner's existing approval exception still requires a PR and passing tests.

The review workflow reads the tested PR through GitHub's API. It runs only
trusted policy code from the default branch. It accepts signed Dependabot
commits for stable npm patch increases in one package tree at a time.
Minor and major changes, changes to the installed package list, unfamiliar
lockfile changes and unrelated files require manual review. This also applies
to security fixes. Inspect the review log if a patch needs manual attention.

The private app needs pull request and contents write access only on this
repository. Keep its client ID in the environment variable
`DEPENDENCY_APP_CLIENT_ID` and its key in the environment secret
`DEPENDENCY_APP_PRIVATE_KEY` under `dependency-approval`, restricted to
the main branch. Keep workflow approval with GITHUB_TOKEN disabled.
Set the repository variable `DEPENDENCY_APPROVAL_ENABLED` to `true` only
after verifying the environment, review rules and tests. To pause approvals,
set it to `false` and cancel any pending approval jobs. Revoke a compromised
key in the app settings. No update job should create a release tag.

Run `node --test scripts/dependencies.test.mjs` to simulate approval and
merge without credentials. For the first real patch, verify the tested SHA,
app review and merge in GitHub and check the subsequent main run.
