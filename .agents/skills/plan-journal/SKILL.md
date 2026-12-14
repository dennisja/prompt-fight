---
name: plan-journal
description: Manage the local git journal for the ._plans directory. Commits plan changes with attributed messages so plan drift is observable. Used internally by plan-ticketize and plan-driver; occasionally invoked directly to view plan history or diff against a baseline.
user-invocable: true
---

# Plan Journal

`._plans/` is its own **local, remote-less git repository** that tracks how plans evolve during execution. This skill owns all git operations against that repo. Other skills call into it rather than running `git` themselves.

## Why

Plans live outside the project repo (they are gitignored / kept locally). Without a journal:

- You cannot tell what a plan used to say vs. what it says now.
- Drift introduced by `plan-driver` mid-execution is invisible.
- Rollback of a bad plan edit requires manual undo.

The plan journal solves this with zero ceremony: one `.git` directory inside `._plans`, no remote, never leaves your machine.

## Invariants

- **Never** add a remote to the plan repo.
- **Never** commit to the outer project's git from this skill.
- All commands run with `git -C <plans-dir>` or after `cd <plans-dir>`.
- Default plans dir: `._plans` relative to project root. Override via argument.
- Commits use the identity `plan-driver <agent@local>` (set on init).

## Actions

The skill is invoked with an `action`:

### `init` — bootstrap if missing

Idempotent. If `._plans/.git` doesn't exist:

```bash
cd ._plans
git init -q -b main
git config user.email "agent@local"
git config user.name "plan-driver"
printf '**/.driver-active\n' > .gitignore
git add -A
git commit -q -m "baseline: initial plans"
```

Every `init` (including on an existing journal) also makes sure `plan-driver`'s sentinel file is ignored, so `add -A` never journals it:

```bash
cd ._plans
grep -qxF '**/.driver-active' .gitignore 2>/dev/null || {
  printf '**/.driver-active\n' >> .gitignore
  git add .gitignore && git commit -q -m "manual: ignore plan-driver sentinel"
}
```

### `baseline` — tag the current state as a plan's starting point

Argument: `<feature>` (e.g. `login-with-outlook`).

```bash
cd ._plans
# Ensure there's a commit that predates tickets.md. If tickets.md already
# exists, move it aside, commit the baseline without it, re-tag, then restore
# tickets.md as a separate commit. (See plan-ticketize for the typical flow.)
git tag "plan/<feature>/baseline"
```

The tag is immutable once set. If the user asks to reset the baseline, confirm loudly before `git tag -f`.

### `commit` — journal a plan change

Arguments: `<message>` (required), `<paths>` (optional, defaults to `-A`).

```bash
cd ._plans
git add <paths or -A>
git diff --cached --quiet || git commit -q -m "<message>"
```

If there is nothing to commit, return success silently (idempotent).

**Message conventions** (enforced by callers, documented here):

| Message prefix                            | When                                            |
| ----------------------------------------- | ----------------------------------------------- |
| `baseline: <scope>`                       | First commit of a plan                          |
| `ticketize: <feature>`                    | `plan-ticketize` first run                      |
| `ticketize(merge): <feature> — <summary>` | `plan-ticketize` merge mode                     |
| `pre-ticket(T<N>): <feature>`             | `plan-driver` snapshot before starting a ticket |
| `drift(T<N>): <feature> — <summary>`      | `plan-driver` patched the plan after a ticket   |
| `done(T<N>): <feature> — <pr-url>`        | `plan-driver` finished a ticket                 |
| `manual: <summary>`                       | User edits made outside the skill flow          |

### `log` — show history for a plan

Argument: `<feature>`.

```bash
cd ._plans
git log --oneline -- "<feature>/"
```

### `diff` — show drift since baseline (or between two refs)

Arguments: `<feature>`, optional `<from>` (default `plan/<feature>/baseline`), optional `<to>` (default `HEAD`).

```bash
cd ._plans
git diff "<from>" "<to>" -- "<feature>/implementation.md" "<feature>/tickets.md"
```

Return the raw diff; the caller decides how to summarize (e.g. paste into a PR body).

### `since-ticket` — diff since the pre-ticket snapshot

Arguments: `<feature>`, `<ticket-id>` (e.g. `T3`).

Finds the most recent commit matching `pre-ticket(T<N>): <feature>` and diffs against `HEAD`. Used by `plan-driver` to generate the "Plan changes during this ticket" section of a PR body.

### `status` — is the plan repo dirty?

```bash
cd ._plans
git status -s
```

Return the list of uncommitted paths. Empty means clean.

## Implementation notes for callers

- Always call `init` before anything else — it's a no-op after the first run.
- After any tool call that could modify `._plans/**`, call `commit` with an attributed message. Never let uncommitted state linger across ticket boundaries.
- When running from a subagent session, remember the subagent doesn't automatically see journal state; pass the relevant commit SHA or message list as part of the follow-up context if needed.

## Troubleshooting

- **"paths are ignored by .gitignore"** when running `git add` from inside `._plans`: the inner `.git` dir is missing or corrupt, causing git to walk up to the outer project repo. Delete `._plans/.git` and re-run `init`.
- **No user identity**: set on every `init`. Don't rely on the user's global config.
- **Wrong cwd**: every action must `cd` into the plans dir explicitly. Don't assume shell state persists.
- **Untracked plan files from before the journal existed**: the baseline commit should sweep everything currently in `._plans/` so the journal starts from the real state. This is expected.

## Not in scope

- Pushing to a remote.
- Cherry-picking between features.
- Any interaction with the outer project's git.
- Managing plans other than via `._plans/<feature>/`.
