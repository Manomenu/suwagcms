# Development

## Requirements

- .NET SDK 10 (`global.json` pins the band), `just`, Docker (it runs the local PostgreSQL).
- A POSIX shell: on Windows use **Git Bash** (the gate's steps and the scripts in `scripts/.internal/` are bash).
  Agents call `Suwagcms.Web/node_modules/.bin/suwgate` and the scripts directly, humans use `just`.
- Node 24 and pnpm 11 (`corepack enable`), for `Suwagcms.Web`, whose packages include the gate (`@maniumek/suwgate`); once per machine
  `pnpm exec playwright install chromium` in `Suwagcms.Web/` for the browser tests.
- For the full gate: `shellcheck`, `gitleaks`, `oasdiff`, `python3` and `curl` (the `criteria` step downloads its pinned `vdoc.py`).
  A missing tool is reported as SKIP (a failure in CI), and the report ends with `NOT VERIFIED: <steps>`.

## Everyday commands

```sh
just                      # every recipe, grouped
just tmux-dev start       # PostgreSQL (compose.yaml, localhost:5563), the API on http://127.0.0.1:6330 (dotnet watch, .env loaded)
                          # and the web app on http://localhost:3330 (pnpm dev) in one tmux session (stop: just tmux-dev stop)
just db up                # the local PostgreSQL alone (also down, reset, psql, logs, status)
just server               # the API alone (suwgate dev server); just web the web app alone
just logs                 # why did it fail? last warnings/errors of the newest server log (see below)
just api-types            # regenerate contract/openapi.json and Suwagcms.Web/src/api/openapi.d.ts after changing a record the API
                          # exposes; then raise the contract's version in contract/package.json
just slow-tests           # the 10 slowest tests of each category, dotnet, e2e, unit (just slow-tests e2e for one, -n 25 for
                          # more): a report, the gate never measures time
just criteria             # every acceptance criterion of the specs with the test that guards it (kind and file:line)
just mutate               # Stryker.NET (MTP runner, preview) on the server code changed since master; needs a master with commits
just sdk-publish 0.1.0    # releases the SDK to nuget.org through CI (docs/release.md)
just up / just down       # the container stack on http://127.0.0.1:8220, then the smoke test
just check-quick          # suwgate check --quick: the repository guards, and for what changed only build, csharpier, the .NET guards
                          # (Suwagcms.Gate), eslint, tsc, shellcheck
just check                # suwgate check: the whole gate, every test, the whole repository (the same CI runs)
just e2e                  # suwgate step e2e: the browser tests alone, with what they need (--headed, -g <name> go to Playwright)
just fmt                  # csharpier and prettier
```

The same without `just`: `Suwagcms.Web/node_modules/.bin/suwgate check --quick`, `… check`, `… dev db up`. What the gate runs and why
is in `suwgate.yml` and in suwgate's README; `suwgate check --verbose` lists every step with its time.

## Settings

Defaults live in `appsettings.json`, laptop values in `appsettings.Development.json`, the rest
come from the environment (`Section:Key` is `Section__Key`: `ConnectionStrings__Default`). A
setting is an options class of the feature that reads it, validated with `ValidateOnStart()`.

## Worktrees

A linked git worktree gets its own test and e2e databases (`suwagcms_test_<suffix>`, `suwagcms_e2e_<suffix>`) and its own e2e
port pair (20000-29999), so checkouts that run the gate or the browser tests at the same time do not collide.
`suwgate dev checkout-env` derives the suffix from the directory name (lower-case, at most 30 characters, plus a hash of the whole
name); the main checkout and CI keep the plain names and ports (`suwagcms_test`, `suwagcms_e2e`, 6331/3331); a value already in the
environment wins. A worktree's databases are left behind, not dropped.

`suwgate check` applies these names to its .NET tests and its browser tests. The server tests' fixture drops and recreates its
database, so in a linked worktree it still refuses to run without `TEST_CONNECTION_STRING` when started outside the gate (`dotnet test`
alone): `eval "$(Suwagcms.Web/node_modules/.bin/suwgate dev checkout-env)"` once in the shell.

## Claude Code hooks

`.claude/settings.json` runs `suwgate hook stop` when Claude stops: the quick gate, which blocks the stop while it fails (the loop is
cut after one retry), skipped when nothing changed since it last passed. The quick gate has a budget of 20 seconds and fails above it;
`SUWGATE_QUICK_LIMIT=<seconds>` raises it on a machine that is slow across the board. It costs what the change costs: the repository
guards, plus build, csharpier, the guards of `Suwagcms.Gate`, eslint, tsc and shellcheck only for what differs from where the branch
left `master` (committed or not, and new files). No server tests; they and the acceptance criteria run in the full gate.

`suwgate hook guard-edit` refuses an agent's edit of the gate and of generated files with a message saying what to run, and of a
migration that already exists. A characterization recording is the agent's to write the first time, fixes included; one git already
tracks is the owner's. `settings.hooks` in `suwgate.yml` adds this repository's own files to its lists.

`.githooks/pre-commit` runs `suwgate hook pre-commit`: gitleaks on what is being committed, then the quick gate. The full gate and CI
run gitleaks too, but a secret found after the push is already on GitHub and in every clone.

`.githooks/pre-push` runs `suwgate hook pre-push` and `suwgate hook guard-pr` in `.claude/settings.json` refuses an agent's push,
pull request and any `--no-verify`: a push or a pull request whose tree has no ship record is refused. `suwgate ship` writes the
record after every step of the gate passed except the browser tests whose files did not change.

## Personal agent rules

Rules that are yours alone (how you commit, which tools you use) go in `CLAUDE.local.md`:
Claude Code loads it, and git ignores it.

## The container stack

`just up` builds both images and starts db, server and web (`docker compose --profile db up -d --build --wait`),
then runs `suwgate dev smoke` against it, as CI does. Settings come from `.env` (copy `.env.example`); every value
has a default. With an external PostgreSQL, set `ConnectionStrings__Default` in `.env` and run
`docker compose up -d --build --wait` (no `db` profile). Use `127.0.0.1`, not `localhost`, in connection strings:
on Windows `localhost` tries IPv6 first and every new connection waits seconds.

The local database of `just db` is the `db` service of `compose.yaml`, so the stack and the server you run by hand share it. Before
the move to suwgate it was a container of its own, `suwagcms-postgres`, with the volume of the same name; its data stays there until
you drop it (`docker volume rm suwagcms-postgres`).

## Logs

The server writes JSON log lines (the built-in console JSON formatter, `Logging:Console` in `appsettings.json`).
`just server` (`suwgate dev server`) also writes them to .artifacts/logs/server.jsonl, the browser tests to .artifacts/logs/e2e-server.jsonl;
the container stack is read with `--compose`. `just logs` prints the last warnings and errors of the newest log, one
line each; `just logs --trace <traceId>` shows every line of one request, with the `traceId` any error response
carries. `--all` shows every level, `-n N` the last N lines.

## Editors

VS Code: accept the recommended extensions (`.vscode/extensions.json`); formatting, tasks and debug launch are set up.
Rider: install the CSharpier plugin; everything else comes from `.editorconfig` and the repo's configs.
Personal files (.idea/, `*.DotSettings.user`) are ignored.
