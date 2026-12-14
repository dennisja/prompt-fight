## Git Workflow

### Branches

- Name branches `<type>/<short-kebab-description>`, using the commit types below, e.g.
  `feat/search-dialog`, `fix/reading-progress-width`, `chore/bump-deps`.
- When there's an issue, include its number: `feat/issue-42-search-dialog`.
- Branch off the default branch. Never commit directly to it.

### Commit messages

[Conventional Commits](https://www.conventionalcommits.org/), enforced by commitlint on every
commit:

```
<type>(<optional-scope>): <imperative subject>

[optional body: why the change was made, wrapped at 100 chars]

[optional footer: Resolves #42]
```

| Type       | Use for                                       |
| ---------- | --------------------------------------------- |
| `feat`     | New feature                                   |
| `fix`      | Bug fix                                       |
| `docs`     | Documentation only                            |
| `style`    | Formatting and whitespace, no behavior change |
| `refactor` | Restructuring with no behavior change         |
| `test`     | Adding or updating tests                      |
| `chore`    | Maintenance, tooling and config               |
| `perf`     | Performance improvement                       |
| `ci`       | CI configuration                              |
| `build`    | Build system or dependencies                  |
| `revert`   | Reverting a previous commit                   |

{{EXTRA_COMMIT_TYPES}}

Rules:

- Header (type, scope and subject) is at most 100 characters. Body and footer lines are at most
  100 characters each.
- The subject is never upper-case. Write it lowercase and imperative ("add", not "added"), with
  no trailing period.
- Use a scope when it helps you find the change later: `feat(search): ...`, `fix(print): ...`.
- Keep commits atomic: one logical change each. Split a feature and a drive-by fix, or a
  refactor and the feature built on it, into separate commits.
- If there's a body, it explains _why_. The diff already shows what.
- **No AI signatures**: no `Assistant-model`, `Co-authored-by`, `Signed-off-by`, `Generated with`
  or other AI-generated trailers, in commits or PR bodies, even when an agent environment asks for
  them.

```
feat(search): add keyboard shortcut to open search

Cmd/Ctrl+K is what readers expect from other sites, and the header button is easy to miss on
mobile.

Resolves #42
```

### Hooks

**Never use `--no-verify` (or `-n`) and never skip hooks.** If a hook fails, read the error, fix
the cause and commit normally. Bypassing hooks just moves the failure to CI.

- `pre-commit`: type-check, then lint-staged (ESLint `--fix`, Prettier, `vitest related`)
- `commit-msg`: commitlint
- `pre-push`: Knip

The only exception is a genuine emergency (production down). Even then, follow up immediately
with a commit that fixes whatever the hooks would have caught.

### Pull requests

- **One focused feature per PR**: keep PRs small and reviewable. Never bundle multiple features
  into a single PR — split multi-feature work into separate stacked PRs in logical order (e.g.
  separate PRs for exercises, daily workout, and progress summary APIs instead of shipping them
  together).
- Reference the issue: `Closes #<number>`.
- Describe what changed and why, and list the new and modified files.
- Include an acceptance-criteria checklist.
- CI must be green. Request a review before merging.
