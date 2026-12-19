# EMF maintenance

The workflow runs against the public repository on main. Times are UTC.

| When | Work |
| --- | --- |
| Daily at 11:51 | Check 18 localized pages, assets, captions and three read-only MCP tools. Audit both npm lockfiles for high and critical findings. |
| Monday at 05:47 | Include moderate and low findings. Review failed Dependabot checks and updates inactive for seven days. Verify release ZIPs, checksums, immutable release settings, main and release tag rules. |
| First Monday | Consider compatible npm patch drafts after the weekly checks. Monthly Dependabot schedules and the separate approval workflow remain unchanged. |

A failed or incomplete check fails its job. Use GitHub Actions notifications and the [security dashboard](https://github.com/makhataibar/emf-design/security). The weekly job summary links to filtered alerts. Verify delivery for the account that last edited the schedule. Success summaries are available in Actions. No issue, external notification or separate report archive is created.

For private diagnosis run these commands in a trusted checkout of main with Node 24, npm and authenticated GitHub CLI. Inspect npm audit locally in worker and tools/claude if needed. Keep details out of public logs and pull requests.

```sh
node .github/maintenance/check.mjs day
node .github/maintenance/check.mjs week
node .github/maintenance/check.mjs controls
node .github/maintenance/fix.mjs preview
```

Missing permissions or malformed results require investigation. The controls check needs repository administration read access. The original Claude release predates immutability and has a pinned tag commit and ZIP hash.

## Access and rollout

1. Use a private GitHub App installed only on makhataibar/emf-design. Grant administration read, contents write and pull requests write. Disable webhooks and grant no ruleset bypass or workflow editing. Keep the Dependabot reviewer separate.
2. Restrict the maintenance environment to the main branch. Store MAINTENANCE_APP_CLIENT_ID as an environment variable and MAINTENANCE_APP_PRIVATE_KEY as an environment secret. Keep the repository variable MAINTENANCE_DRAFTS_ENABLED unset during setup.
3. After owner review and merge, run EMF maintenance manually on main with rehearsal off. Verify all checks including access to bypass actors. The controls job requests only administration read. The draft job alone requests write permissions.
4. As the owner, run with rehearsal on. Confirm the deliberate failure notification in GitHub, one draft containing only docs/maintenance-rehearsal.md, the owner mention and automatic package tests. Repeat to check deduplication. Close without merging and remove the test branch. Compare tags, published releases and rulesets before and after. Keep the draft switch off.
5. Set the repository variable MAINTENANCE_TEST_RUN_NUMBER to the next EMF maintenance workflow run number (not the run ID). Only the first attempt of that numbered daily schedule can trigger the isolated failure. If a different run takes the number, clear the variable and verify no test ran before choosing a new number. Clear it after the scheduled run. Check the daily job separately and match the owner's GitHub inbox notification to the scheduled run ID. A PR mention or manual run does not count.
6. Set MAINTENANCE_DRAFTS_ENABLED to true only after verification. Unset it to stop scheduled writes. Disable the workflow and revoke the app installation if credentials are compromised.

Drafts require successful weekly and controls jobs. Repairs cover known local document names, stable Claude installation references and listing metadata. The patch policy rejects minor or major updates, changed package paths and unverified sources. An existing overlapping PR suppresses the draft. Advisory updates stay with Dependabot. Unknown repairs require human review. Maintenance never approves, merges, publishes or changes protections.

GitHub hides bypass actors from the read-only App. It verifies public rules and compares each ruleset ID and update time against the owner-verified baseline. Any edit blocks drafts until the owner inspects all exemptions and updates the baseline through review. Owner checks also validate the actor list directly when available.
