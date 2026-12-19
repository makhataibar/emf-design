# Install EMF Design in Claude Code

This GitHub marketplace provides the six EMF skills. It works independently of the Claude Directory. No EMF login or remote EMF service is needed.

In Claude Code, run these commands one at a time. Review the source before accepting the trust prompt.

```text
/plugin marketplace add makhataibar/emf-design#claude-v1.0.0
/plugin install emf-design@emf-design
```

Restart Claude Code. In `/plugin`, check that EMF Design 1.0.0 is enabled. Try
`/emf-design:tokens What is the EMF table corner radius?` and check for
`--emf-radius-table` and `16px`. The other skills are `analyst`, `designer`,
`emf-design`, `implement` and `screenshot`. Use fictional data and redacted images.

## Switch to a newer stable version

The tag pins the marketplace to this release. For a user-scope install,
run the following in a terminal, then follow the install commands in the
[new stable release](https://github.com/makhataibar/emf-design/releases).
Keep the previous tag if you need to roll back.

```sh
claude plugin uninstall emf-design@emf-design --keep-data
claude plugin marketplace remove emf-design
```

To try the downloadable ZIP for one session, unzip it into an empty folder
and run `claude --plugin-dir /path/to/extracted-folder`. Choose the folder
that contains `.claude-plugin/plugin.json`.
