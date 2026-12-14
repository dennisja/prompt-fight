# Plan loop settings

`plan-driver`, `ticket-implementer` and `ticket-reviewer` work in any project. What they need to
know about _this_ project (how to check the work, what conventions to enforce, how to try it in
a browser) lives in the project, in a `## Plan loop` section of its agent instructions.

## Where the skills look

In order, the first that has a `## Plan loop` section wins:

1. `AGENTS.md` at the repo root
2. `CLAUDE.md` at the repo root
3. `.cursor/rules/*.md` / `.mdc`

If none has one, `plan-driver` infers the values (below), shows them to the user with its
push/PR question, and offers to write the section. Subagents never go looking: the driver pastes
the resolved settings into their prompts.

## Fields

All optional. Commands are run from the repo root (or the ticket's worktree).

| Field                    | Used by              | Meaning                                                                                                                                                     |
| ------------------------ | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Full checks**          | driver               | Commands run before shipping each ticket, in order. Add notes like "load `.env` first" or "run in a separate worktree".                                     |
| **Targeted checks**      | implementer          | Commands scoped to touched paths, with `<paths>` as a placeholder.                                                                                          |
| **Review checklist**     | reviewer             | Project conventions to enforce beyond general code quality (file size limits, import rules, test location, copy constants, …).                              |
| **Best-practice skills** | implementer/reviewer | Other installed skills to apply, and when (e.g. "`next-best-practices` when Next.js files change").                                                         |
| **Runtime verification** | implementer/reviewer | Path to the project's browser/runtime recipe: how to start the app, seed data, sign in, what to stub. Or "none".                                            |
| **Workspace**            | driver               | `worktree` to always do ticket work in a worktree outside the repo, plus its setup steps (dependencies, env files, generated code, git hooks, port to use). |
| **Never**                | everyone             | Hard limits, e.g. "never apply migrations to a remote database", "never send real email".                                                                   |

## Inferring when there is no section

Look at the project's own tooling and use what it already defines:

- `package.json` scripts (`typecheck`, `test`, `lint`, `build`) with the lockfile's package
  manager; `Makefile` / `justfile` targets; `pyproject.toml` (ruff, mypy, pytest); `Cargo.toml`
  (`cargo check`, `cargo clippy`, `cargo test`); `go.mod` (`go vet`, `go test ./...`).
- CI workflows (`.github/workflows/*`) show which checks the project considers required.
- Conventions from the agent instructions and any lint config. Don't invent rules.

Prefer the project's scripts over raw tool invocations. Leave out anything that deploys, migrates
a shared database or talks to production.

## Template

```markdown
## Plan loop

Settings for the plan-driver, ticket-implementer and ticket-reviewer skills.

- **Full checks** (in order, before shipping a ticket):
  1. `npm run typecheck`
  2. `npm test`
  3. `npm run lint`: no new warnings
  4. `npm run build`: in a separate worktree if a dev server is running here
- **Targeted checks**: `npx eslint <paths>`, `npx vitest run <paths>`
- **Review checklist**: files under 200 lines; tests in `__tests__/` next to the code; …
- **Best-practice skills**: `<skill>` when `<files>` change
- **Runtime verification**: `docs/runtime-verification.md`
- **Workspace**: worktree at `../<repo>-<ticket>`; copy `node_modules` and `.env`; run
  `npx husky` so commit hooks work; dev port 3005
- **Never**: apply migrations to a remote database; send real email
```
