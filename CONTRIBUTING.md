# Building EMF Design

Use Node 24, npm, zip and unzip. Run these commands from the repository root.

```sh
npm ci --prefix worker
npm test
```

Submit the `claude/` folder to the Claude Directory. Edit the source files at
the repository root, then run `npm run sync:claude` and commit the generated
folder alongside the source changes. The sync copies only the approved files.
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
The hosted runner uses Claude Code 2.1.114. The release tests use a local Git
repository and a simulated GitHub CLI. They do not publish anything.

### Prepare one platform

- Claude Code — Update `.claude-plugin/plugin.json`, the catalog entry in
  `.claude-plugin/marketplace.json` and the pinned tag in [INSTALL.md](INSTALL.md).
  Run `npm run sync:claude` and commit the generated changes.
- ChatGPT — Set the package version in `distribution/submission/version.json`.
  Review the listing and reviewer demo. The Worker version is independent.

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
Only the release job can publish. It uploads the selected ZIP and SHA256SUMS,
then downloads and verifies both files. Check the Actions run and release
assets. From the download directory run `shasum -a 256 -c SHA256SUMS`.

Never force, move or reuse tags. If a run fails, inspect the tag and any
draft or published release before retrying. For a code fix use a new version.
The workflow does not overwrite releases, deploy the Worker, submit packages
to directories or monitor reviews.
