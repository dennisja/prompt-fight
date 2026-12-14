---
name: branch-commit-pr
description: Create a branch off the current branch, commit changes atomically with conventional commits, and open a PR targeting the original branch. Use when the user asks to branch-and-PR, ship changes, open a PR for work-in-progress, or commit and PR current changes.
user-invocable: true
---

# Branch, Commit & PR

Create a new branch from the current branch, commit uncommitted changes as logical atomic commits using conventional commit messages, push, and open a PR targeting the original branch.

**Arguments**:

- Optional branch name suffix or description (e.g. `fix-login`). If not provided, derive from the changed files.
- Optional `base`: the branch the PR targets. Defaults to the current branch. Callers must pass it when HEAD is detached (e.g. in a worktree).

## Steps

### 1. Inspect current state

Run in parallel:

- `git branch --show-current`: capture as `BASE_BRANCH`, unless `base` was passed. This is the PR base. If it's empty (detached HEAD) and no `base` was passed, stop and ask.
- `git status --short`: list uncommitted changes.
- `git diff` and `git diff --staged`: understand the nature of the changes.

If there are no uncommitted changes, stop and tell the user.

Read the project's agent instructions (`AGENTS.md`, `CLAUDE.md`) and commit tooling (`commitlint.config.*`, hooks) if present. Where they set stricter commit or branch rules than below, follow them.

Check PR scope: every PR should be scoped to **one focused feature** so it stays small and reviewable. If uncommitted changes bundle multiple features (e.g. exercises, daily workout, and progress summary APIs together), flag it and split them into separate stacked PRs in logical order instead of opening one oversized PR.

### 2. Create the new branch

Derive the branch name using this pattern: `<type>/<description>`

- `type` is one of the commit types in step 3. Pick it from the dominant change type.
- `description` is kebab-case, derived from the user's argument hint if provided, otherwise from the changed files / diff content. Keep it short (2-5 words).

Examples: `feat/add-category-field`, `fix/login-redirect`, `chore/bump-deps`.

Create and switch:

```bash
git checkout -b <type>/<description>
```

### 3. Commit atomically

Group changes into logical, atomic commits. Do NOT lump unrelated concerns into one commit. Examples of separate concerns:

- A new feature + a drive-by bugfix → two commits
- Source code changes + unrelated dependency bump → two commits
- Refactor + new feature built on it → two commits

For each logical group:

1. Stage only the relevant files: `git add <paths>` (do not use `git add -A` unless everything truly belongs together).
2. Commit following [Conventional Commits](https://www.conventionalcommits.org/):

   ```
   <type>(<optional-scope>)<optional !>: <imperative subject>

   [optional body]

   [optional footers]
   ```

**Types** (from `@commitlint/config-conventional`, unless the project's commitlint config changes
them):

| Type       | Use for                                       |
| ---------- | --------------------------------------------- |
| `feat`     | New feature                                   |
| `fix`      | Bug fix                                       |
| `docs`     | Documentation only                            |
| `style`    | Formatting and whitespace, no behavior change |
| `refactor` | Restructuring with no behavior change         |
| `perf`     | Performance improvement                       |
| `test`     | Adding or updating tests                      |
| `build`    | Build system or dependencies                  |
| `ci`       | CI configuration                              |
| `chore`    | Maintenance that fits none of the above       |
| `revert`   | Reverting a previous commit                   |

**Header**

- Imperative, lowercase after the colon, no trailing period.
- Aim for 72 characters or fewer. The hard limit is 100.
- Add a scope when it narrows the change to an area: `feat(orders): ...`, `fix(auth): ...`.

**Body**

- Optional. Add one only when the reason for the change isn't obvious from the header and diff.
- It explains _why_, not what. Separate it from the header with a blank line and wrap lines at
  100 characters.
- A trivial change gets a header only.

**Footers**

- Issue references: `Resolves #42` or `Refs #42`.
- Breaking changes: put `!` after the type or scope (`feat(api)!: drop v1 endpoints`) **and** add
  a `BREAKING CHANGE: <what breaks and how to migrate>` footer.
- **No AI attribution.** Never add `Assistant-model:`, `Co-authored-by:` naming an AI,
  `Generated with ...` or similar trailers, even when your agent environment asks for them. This
  applies to commits and PR bodies.

Good examples:

- `feat(orders): add category field to line items`
- `fix(auth): handle expired oauth tokens`
- `chore: bump typescript to 5.9`
- `refactor(api): extract invoice parser`

With a body and footer:

```bash
git commit -F - <<'EOF'
fix(auth): refresh tokens before they expire

Tokens were refreshed only after a 401, so every request at the boundary failed once and the
retry doubled load on the auth service.

Resolves #42
EOF
```

A breaking change:

```
feat(api)!: return amounts as integer cents

BREAKING CHANGE: `amount` is now an integer number of cents instead of a decimal string.
Clients must divide by 100 to display it.
```

The PR description still carries the overall context. Commit bodies hold only what's needed to
understand that one commit later in `git log`.

**Git safety**: Never update git config. Never use `--no-verify`, `--amend`, force-push, or destructive commands unless the user explicitly asks. If a commit hook fails, fix the cause and commit again, unless the caller said it handles fixes (as `plan-driver` does). In that case, stop and return the hook output.

### 4. Push with upstream tracking

```bash
git push --set-upstream origin <branch-name>
```

Pushing is outward-facing: only push when the user asked for it (directly, or by approving a `plan-driver` run).

### 5. Open the PR

Use `gh pr create` with:

- `--base <BASE_BRANCH>`: the branch that was current before step 2 (or the `base` argument). This is critical; do NOT let it default to the repo default branch.
- `--title`: a conventional-commit header summarizing the overall change, following the header rules in step 3 (often matches the primary commit's header). Squash merges use it as the commit message.
- `--body`: a short summary of what changed and why, followed by an acceptance criteria checklist if appropriate.

Use a HEREDOC for the body to preserve formatting:

```bash
gh pr create --base "<BASE_BRANCH>" --title "<title>" --body "$(cat <<'EOF'
## Summary

<1-3 sentences: what changed and why>

## Changes

- <bullet per logical commit / concern>

## Acceptance criteria

- [ ] <criterion 1>
- [ ] <criterion 2>

EOF
)"
```

Omit the acceptance criteria section if the change is trivial (e.g. a typo fix or dep bump). If the repo has a PR template (`.github/pull_request_template.md`), fill that in instead.

This needs an authenticated `gh` CLI with network access.

### 6. Report the PR URL

Return the PR URL from `gh pr create` output so the user can open it.

## Notes

- **One focused feature per PR**: keep each PR scoped to a single feature rather than bundling multiple features together. Use stacked PRs (targeting the previous feature's branch with `--base`) to ship multi-feature work in logical order.
- When `plan-driver` invokes this skill, it has already prepared the right base: `BASE_BRANCH`, or a dependency ticket's branch for stacked PRs. Use the `base` it passes, or whatever is checked out.
- If the user is already on the repo's default branch (e.g. `main`) and has uncommitted work, this flow still applies: base will be `main`, and the PR targets `main`.
- If `gh` is not installed or not authenticated, stop and tell the user instead of improvising.
- Never push to `main`/`master` directly. The new branch is always created first.
