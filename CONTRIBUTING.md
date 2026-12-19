# Building EMF Design

Use Node 24, npm, zip and unzip. Run these commands from the repository root.

```sh
npm ci --prefix worker
npm test
```

The Claude plugin lives at the repository root. Its portable bundle is
`dist/claude/emf-design.zip`. The ChatGPT submission is
`dist/submission/emf-design-1.1.0.zip`. The Worker build is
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
