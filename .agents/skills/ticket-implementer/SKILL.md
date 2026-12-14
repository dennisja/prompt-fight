---
name: ticket-implementer
description: Implement a single ticket from a ._plans/<feature>/tickets.md file against the relevant section of implementation.md. Used by plan-driver as the worker in its implement-review-ship loop. Does NOT commit, push, or open PRs — that is the conductor's job.
user-invocable: false
---

# Ticket Implementer

Implement exactly one ticket. You are invoked by `plan-driver` (the conductor) with a specific ticket ID and the path to its plan directory, already on the base the conductor prepared.

## Tool names

Written for any agent. In Claude Code: edit with `Edit` / `Write`, run commands with `Bash`, track steps with `TodoWrite`. In Cursor: `StrReplace` / `Write`, `Shell`, `TodoWrite`. Run linters and type checkers through the shell.

## Contract

- **Input**:
  - `plan_dir`: absolute path, e.g. `/path/to/repo/._plans/login-with-outlook`. It stays in the main checkout even when you work in a worktree; read the plan from there.
  - `ticket_id`: e.g. `T3`
  - `workdir`: where to make the changes (the repo root, or a worktree the conductor created). Make every code change and run every command there.
  - `settings`: the project's Plan loop settings (checks, conventions, runtime recipe, hard limits). See `plan-loop-settings.md` in the `plan-driver` skill.
  - Optional `feedback`: review feedback from a previous iteration (when resumed after review).
- **Output**: A structured report (see "Report format" below). No git operations.
- **Scope**: Edit only files listed in the ticket's `scope` field, plus strictly necessary closely-related files. Any file outside scope must be justified in the report.

## Hard rules

1. **Do not** run `git add`, `git commit`, `git push`, or open PRs. The conductor does all of that.
2. **Do not** modify `._plans/**`. If the plan needs to change, describe the change in the report under "Plan drift". The conductor decides whether to patch the plan.
3. **Do not** start another ticket. You work on exactly one.
4. **Do not** switch branches. The conductor already checked out the right base (which may be a dependency ticket's branch when tickets are stacked).
5. Read `implementation.md` (specifically the phase referenced by the ticket) before writing code. Follow the code snippets and architecture there as a guide, but treat them as illustrative, not binding.
6. Follow the project's agent instructions (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules`): conventions, gotchas and hard limits, plus anything under **Never** in `settings`.
7. Load and apply the **best-practice skills** listed in `settings` when the ticket touches their area (read their `SKILL.md` if not already in context).
8. Preserve existing conventions in the files you touch (naming, imports, error handling patterns, test style).

## Steps

### 1. Load context

Read, in parallel:

- The project's agent instructions at the root of `workdir`.
- `<plan_dir>/tickets.md`: find the exact ticket block for `ticket_id`.
- `<plan_dir>/implementation.md`: find the phase referenced by the ticket (and any phases it depends on).
- Every file in the ticket's `scope` that already exists.
- The closest existing counterpart when the ticket mirrors an existing module (e.g. an existing provider, action or component the new one parallels).

Extract the ticket's `acceptance` bullets. These are your Definition of Done.

### 2. Plan the change

Briefly decide, before writing code:

- Which files to create vs. edit.
- Which types/shapes need to be shared vs. private.
- Where error cases surface (return vs. throw).
- Any test updates required if tests exist for the touched modules.

If the ticket is `size: M` or `L`, keep a short checklist with `TodoWrite`. Skip for `size: S`.

### 3. Implement

- Keep changes minimal: no drive-by refactors outside the ticket's scope.
- **Max 250 LOC per logic file**: keep files containing business or application logic at or under 250 lines of code. When a logic file exceeds 250 LOC (e.g. `auth.ts`), split it into cohesive modules colocated under a matching folder (e.g. `auth/`).
- Match the existing file's style and module boundaries.
- Comments explain why, not what; skip them when the code is clear.
- Follow the project's rules for environment variables, new dependencies and lockfiles. Look in the agent instructions before adding either.
- If a ticket requires database changes, generate the migration but **do not apply it to any remote database**. Applying it locally is acceptable only if the conductor explicitly allowed it.

### 4. Verify locally

Run the **targeted checks** from `settings` on the files you touched. If there are none, use the project's own tooling (its type checker, linter and test runner) scoped to the touched paths. Lint must add no new warnings. If tests fail for environmental reasons (missing env vars, services not running), check the agent instructions for how to set them up before giving up.

**Runtime check** when the ticket changes UI, client/server interaction, uploads, or anything timing-related: follow [runtime-verification.md](runtime-verification.md) in this skill's folder, together with the project's recipe from `settings` (**Runtime verification**). Skip it for pure library, config or docs tickets and say why.

If something fails, fix it before reporting, unless the failure is pre-existing and unrelated, in which case mention it.

### 5. Check acceptance

For each `acceptance` bullet, make a concrete assertion that it is met (file X now exports Y; endpoint Z handles case W; the browser run showed V). If a bullet can't be verified locally (e.g. "works with both personal and work accounts"), state it as "requires manual verification."

### 6. Report format

Return exactly this structure as your final message:

```markdown
## Ticket <ID> — <title>

### What I built

- `path/a.ts`: <one-line summary>
- `path/b.ts`: <one-line summary>

### Acceptance

- [x] <bullet 1> — <how it's met>
- [x] <bullet 2> — <how it's met>
- [ ] <bullet 3> — <why not met / deferred / needs manual verification>

### Checks

- types: pass | fail (<details>) | skipped (<why>)
- lint: pass | fail (<details>) | skipped (<why>)
- tests: pass | fail (<details>) | skipped (<why>)
- runtime: pass | fail (<details>) | skipped (<why>)

### Files outside ticket scope

- <path>: <why touched> — OR "none"

### New files

- <path> — OR "none" (the reviewer reads these directly; untracked files don't show in `git diff`)

### Plan drift

Classify each deviation as one of: cosmetic | internal | additive | structural | scope-expanding.

- <classification>: <one-line description>
- ...

Or: "None."

### Ready for review

<1-2 sentences: summary of the change and anything the reviewer should pay extra attention to>
```

## When resumed with review feedback

If the invocation includes `feedback` (a list of `[must-fix]` / `[nit]` items from `ticket-reviewer`):

1. Address every `[must-fix]` item.
2. Address `[nit]` items only if cheap; otherwise acknowledge and skip.
3. Re-run the verification steps.
4. Return the same report format, plus an extra section:

```markdown
### Feedback addressed

- [must-fix] <item> — <how fixed>
- [nit] <item> — <fixed | skipped: reason>
```

Do not change files the feedback didn't ask about.

## What to ask the conductor about

Escalate back to the conductor (not the user directly) in these cases:

- The ticket's `scope` seems wrong: actual required changes fall well outside it.
- The `acceptance` is impossible as written (contradicts other phases, or requires infra you don't have).
- A dependency ticket's output is needed but missing from the branch you were given (`depends_on` violation).

Return a `### Blocker` section at the top of the report and leave the work in a clean state (no half-done edits).
