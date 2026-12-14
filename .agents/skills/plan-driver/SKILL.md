---
name: plan-driver
description: Autonomously drive an implementation plan from start to finish. For each ticket in ._plans/<feature>/tickets.md, dispatches an implementer subagent, then a reviewer subagent, incorporates feedback, verifies, commits via branch-commit-pr, patches the plan on drift, and moves to the next ticket. Stops only when every ticket is done. Use when the user says "drive the plan", "execute the plan", "run the plan for <feature>", or similar.
user-invocable: true
---

# Plan Driver

The conductor. Execute an entire plan ticket-by-ticket using the implement → review → verify → ship loop, until every ticket is `done`. Keep context hygienic by spawning fresh subagents per ticket by default.

**Argument**: path to a plan directory (e.g. `._plans/login-with-outlook`). If absent, infer from the currently open file or the most recently modified plan directory; if ambiguous, ask.

## Tool names

Written for any agent. Map the generic steps to your tools:

| Step                            | Claude Code                                       | Cursor                                             |
| ------------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Implementer subagent            | `Agent`, `subagent_type: general-purpose`         | `Task`, `subagent_type: generalPurpose`            |
| Reviewer subagent (read-only)   | `Agent`, `subagent_type: Explore` (no edit tools) | `Task`, `subagent_type: explore`, `readonly: true` |
| Resume a subagent with feedback | `SendMessage` to the implementer                  | resume the `Task`                                  |
| Ask the user                    | `AskUserQuestion`                                 | `AskQuestion`                                      |

Other agents: use the closest equivalent. Without subagents, run each role in sequence yourself, keeping the reviewer pass read-only.

## The loop (high level)

```
init plan journal
resolve project settings; confirm them and push/PR permission with the user
while there is a pending ticket whose deps are done:
    pick next ticket
    prepare its branch (base branch, or stacked on an unmerged dependency)
    decide: new subagent or inline?
    snapshot plan journal (pre-ticket)
    dispatch implementer subagent
    dispatch reviewer subagent (read-only)
    while verdict == CHANGES_REQUESTED and iterations < 3:
        resume implementer with feedback
        re-dispatch reviewer
    if verdict == ESCALATE:
        ask user, act on their choice
    verify (the project's full checks)
    if plan drifted:
        classify; patch implementation.md or ask user
        regenerate tickets.md via plan-ticketize (merge mode)
        journal drift commit
    branch-commit-pr for the code changes
    journal done commit with PR url
    mark ticket done (status, pr, branch) in tickets.md
```

Stop only when all tickets show `status: done`.

## Sibling skills this uses

- `plan-journal`: every plan repo operation.
- `plan-ticketize`: to regenerate `tickets.md` after plan drift.
- `ticket-implementer`: the worker, run as a subagent.
- `ticket-reviewer`: the critic, run as a read-only subagent.
- `branch-commit-pr`: to commit and open a PR per ticket.
- The project's **Plan loop settings** (see [plan-loop-settings.md](plan-loop-settings.md)) and any best-practice skills they list.

Read each skill's `SKILL.md` if it isn't already in context before invoking it. Sibling skills sit next to this one (`../<skill>/SKILL.md` relative to this file).

## Hard rules

1. **Never implement anything yourself.** You are the conductor. All code changes happen inside implementer subagents.
2. **Never skip review.** Every ticket gets reviewed before it is committed.
3. **Never commit without an APPROVED verdict and a passing verification step.**
4. **Every ticket gets its own PR**, opened via `branch-commit-pr`. Its base is `BASE_BRANCH`, or the branch of an unmerged ticket it depends on (stacked).
5. **Plan drift must be journaled.** Any change to `implementation.md` or `tickets.md` goes through `plan-journal commit` with an attributed message.
6. **Session hygiene**: spawn a NEW subagent per ticket unless the inline rule (below) clearly applies.
7. **Push and open PRs only after the user agreed** at the start of the run.
8. **Stop only when every ticket is done** or the user explicitly halts you.
9. **Leave the user's environment alone.** Never switch branches, build or run a second dev server in a checkout the user is serving from (see Step 2).

## Step 0: Start of run

1. Record the starting branch: `git branch --show-current`. This is `BASE_BRANCH`.
2. Record `PLAN_DIR` and `PLANS_ROOT` as **absolute** paths in this checkout (e.g. `/path/to/repo/._plans/<feature>` and `/path/to/repo/._plans`). Plans are usually gitignored, so they never exist inside a worktree: always pass these absolute paths to subagents and to `plan-journal`.
   Then, if tickets will run in the repo root (no worktree, see Step 2), ensure the working tree is clean (or only has known `._plans/**` edits). If it has uncommitted non-plan changes, stop and ask the user. You don't want to mix them in. In worktree mode the user's own edits here don't matter.
3. Resolve `SETTINGS`, the project's Plan loop settings, as described in [plan-loop-settings.md](plan-loop-settings.md): read the `## Plan loop` section of the agent instructions, or infer the values from the project's tooling when there is none.
4. Ask the user once, before any work, in a single question: "This run will push one branch per ticket and open a PR for each, and verify each ticket with: <the full checks from `SETTINGS`>. OK?" If the settings were inferred, also offer to add them to the agent instructions as a `## Plan loop` section. Without a yes to pushing, stop after committing locally and tell them which branches to push.
5. Initialize the plan journal: invoke `plan-journal` with `action: init`, then `action: baseline` for this feature (no-op if the baseline tag already exists). Pass `PLANS_ROOT` as the plans dir on every `plan-journal` call, wherever your shell happens to be.
6. Parse `<plan_dir>/tickets.md`. Validate the schema; if it's malformed or missing, invoke `plan-ticketize` first and then re-parse. Files written before the `branch` field existed are fine: treat a missing `branch` as `-`.
7. Build a DAG of tickets from `depends_on`. Reject cycles.
8. Create the sentinel file `<plan_dir>/.driver-active` containing `BASE_BRANCH` and a timestamp, so hooks (if configured) know a driver is running. The plan journal ignores it. Remove it at the very end.

## Step 1: Pick the next ticket

- Scan tickets in order.
- Pick the first with `status: pending` whose `depends_on` tickets all have `status: done`.
- If none qualify but `pending` tickets remain, something is wrong with the DAG. Stop and report.
- If zero `pending` tickets remain, go to "Finish."

## Step 2: Prepare the ticket's branch

Work out `TICKET_BASE`, the branch this ticket builds on:

1. `git fetch origin`. The user may have rebased or merged PRs since the last ticket, so compare local and remote branches before building on them.
2. For each ticket in `depends_on`, check whether its PR is merged into `BASE_BRANCH` (`gh pr view <pr> --json state`, or `git merge-base --is-ancestor <dep-branch> origin/<BASE_BRANCH>`).
3. Then:
   - No dependencies, or all merged → `TICKET_BASE = BASE_BRANCH`.
   - Exactly one unmerged dependency, or unmerged ones forming a single chain → `TICKET_BASE` is the branch of the latest ticket in that chain (the `branch` field in `tickets.md`). The PR will be stacked on it.
   - Unmerged dependencies on separate branches → ESCALATE (Step 8): ask the user to merge one first, or to approve stacking the later ticket on a merge of both.
4. Pick the start point: `origin/<TICKET_BASE>` if it exists on the remote (check that a local branch isn't ahead of it), else the local `<TICKET_BASE>`. Record its SHA as `BASE_SHA`; the reviewer diffs against it, so upstream changes never show up as part of the ticket.
5. Choose where the work happens, `WORKDIR`:
   - If `SETTINGS` asks for a worktree, or a dev server is running from this checkout (check with `pgrep -fl` for the project's dev command), create a worktree **outside** the repo: `git worktree add --detach ../<repo>-<ticket_id> <BASE_SHA>` (detached because a branch can't be checked out in two places). Never create it inside the repo: test runners and linters in the main checkout would pick up its files. Don't pull or check out anything in the main checkout.
     Then set it up with the steps `SETTINGS` lists. If it lists none: install dependencies with the lockfile's package manager in frozen mode, copy untracked env files (`.env*`) from the main checkout, run any generate step the project needs, and reinstall git hooks if they live in a generated folder (e.g. `npx husky`). Without hooks, commits from the worktree silently skip the project's checks.
   - Otherwise `git checkout --detach <BASE_SHA>` here and use the repo root as `WORKDIR`.

Independent tickets branch from `BASE_BRANCH`; dependent ones stack. Never branch a dependent ticket from a base that lacks its dependency's code.

## Step 3: Decide session: new or inline

Default: **new subagent**. Reuse the current implementer only if ALL of:

- The previous ticket finished in this very run.
- The next ticket has `size: S`.
- The next ticket shares ≥ 50% of its `scope` files with the previous ticket's `scope`, OR the previous ticket's report said "this directly enables the next ticket."
- Fewer than 2 tickets have been inlined in a row.

Otherwise, new subagent.

## Step 4: Snapshot the journal

Before touching anything for this ticket, invoke `plan-journal`:

- `action: commit`
- `message`: `"pre-ticket(<ticket_id>): <feature>"`

If the plan repo is clean, this is a no-op (the skill handles idempotency).

## Step 5: Dispatch the implementer

Spawn the implementer subagent (see "Tool names") with:

- `description`: 3-5 word summary of the ticket.
- `prompt`: a detailed message containing:
  - A directive to load and follow the `ticket-implementer` skill, with the absolute path to its `SKILL.md` (subagents don't always see the same skill list you do), and to follow the project's agent instructions (`AGENTS.md`, `CLAUDE.md` or equivalent).
  - `SETTINGS`, pasted inline.
  - `plan_dir` (= the absolute `PLAN_DIR`), `ticket_id` and `WORKDIR`, with a note that the plan lives outside `WORKDIR` when it's a worktree.
  - The full ticket block pasted inline (so the subagent doesn't have to hunt).
  - The phase excerpt from `implementation.md` (paste just the relevant section, not the whole file).
  - `TICKET_BASE`, and a note that it must not switch branches.
  - For inlined continuation: the previous ticket's ID and PR URL.

Capture the subagent's returned report.

If the report has a `### Blocker` section, treat it like an ESCALATE (go to Step 8).

## Step 6: Dispatch the reviewer

Spawn the read-only reviewer subagent (see "Tool names") with:

- `description`: `review <ticket_id>`.
- `prompt`:
  - A directive to load and follow the `ticket-reviewer` skill, with the absolute path to its `SKILL.md`.
  - `SETTINGS`, pasted inline.
  - `plan_dir` (= the absolute `PLAN_DIR`), `ticket_id`, `WORKDIR`, `base_ref` (= `BASE_SHA`).
  - The full implementer report.
  - Ticket block + phase excerpt (same as implementer).

Capture the verdict.

## Step 7: Iterate on review

| Verdict           | Action                                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| APPROVED          | Go to Step 9 (verify).                                                                                                                     |
| CHANGES_REQUESTED | Resume the implementer with the reviewer's `[must-fix]` items as `feedback`. Then re-dispatch the reviewer. Cap at **3 iterations total**. |
| ESCALATE          | Go to Step 8.                                                                                                                              |

On the 3rd CHANGES_REQUESTED without reaching APPROVED: convert to ESCALATE and ask the user what to do (accept with remaining nits? defer? rewrite the ticket?).

## Step 8: User escalation

Ask the user (see "Tool names") with:

- A clear 1-2 sentence summary of the situation.
- The reviewer's escalation question (if any) or yours.
- 2-4 options, each with concrete follow-up behavior.

Common options to offer:

- "Approve as-is and continue." → treat as APPROVED; record the caveat in the PR body.
- "Modify the plan: <specific change>." → patch `implementation.md` manually, regenerate tickets, resume.
- "Split this ticket into T<N>a and T<N>b." → regenerate tickets, mark the current one cancelled, move on.
- "Abort the driver." → clean up the sentinel file and stop.

Wait for the user's answer before proceeding. Their answer becomes the next action.

## Step 9: Verify before shipping

The reviewer can't run the full suite and the implementer only runs targeted checks, so the conductor runs the **full checks** from `SETTINGS` in `WORKDIR`, in order (typically types, tests, lint, build). Lint must add no new warnings compared to `TICKET_BASE`. Follow any notes the settings attach to a check (env files to load, running the build in a separate worktree, and so on).

If anything fails, resume the implementer with the failure output as `[must-fix]` feedback, then re-review (counts toward the 3-iteration cap).

## Step 10: Handle plan drift

Look at the implementer's "Plan drift" section and the reviewer's "Approved deviations":

| Class           | Action                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------ |
| cosmetic        | Patch `implementation.md` silently (rename, path fix). Patch `tickets.md` scope if needed.                   |
| internal        | Patch `implementation.md`: update the code snippet or note the swap.                                         |
| additive        | Add the new file/helper to the plan's File Map and mention in the relevant phase. Update `tickets.md` scope. |
| structural      | Should have triggered ESCALATE in Step 7. If it didn't, escalate now.                                        |
| scope-expanding | Should have triggered ESCALATE. If it didn't, escalate now.                                                  |

For every accepted patch:

1. Edit `<plan_dir>/implementation.md` with the minimum change needed.
2. Re-run `plan-ticketize` in merge mode to refresh `tickets.md` for the remaining tickets. It preserves `status`, `pr` and `branch` on tickets already done/in progress.
3. Invoke `plan-journal` with `action: commit`, `message: "drift(<ticket_id>): <feature> — <one-line summary>"`.

If there is NO drift, skip this step entirely.

## Step 11: Ship the code

Invoke the `branch-commit-pr` skill (read its SKILL.md if not in context) in `WORKDIR`, so the new branch and the PR base are `TICKET_BASE`. Pass:

- Argument: the ticket ID + short slug, e.g. `T3-session-refresh`.
- `base`: `TICKET_BASE`. Required in a worktree, where HEAD is detached and there is no current branch to read it from.
- In the PR body, include these sections:
  - **Summary**: 1-3 sentences from the ticket title + acceptance.
  - **Ticket**: `<ticket_id>` from `<plan_dir>/tickets.md`.
  - **Stacked on**: the dependency PR, if `TICKET_BASE` isn't `BASE_BRANCH` ("merge #<n> first").
  - **Changes**: one bullet per file touched.
  - **Verification**: the Step 9 results and the implementer's runtime check.
  - **Plan changes during this ticket**: paste the output of `plan-journal since-ticket <feature> <ticket_id>` (empty diff → omit this section).
  - **Acceptance criteria**: copy the ticket's `acceptance` as a checkbox list.
  - **Deviations from plan**: the drift classifications (cosmetic/internal/additive). Omit if none.

Tell `branch-commit-pr` that you handle fixes: if a commit hook fails, it must stop and return the output rather than edit code. Resume the implementer with that output as `[must-fix]` feedback, re-review (counts toward the 3-iteration cap), then invoke `branch-commit-pr` again.

Capture the PR URL and the new branch name returned by `branch-commit-pr`. If you used a worktree, remove it once the branch is pushed (`git worktree remove`).

## Step 12: Mark the ticket done

1. Edit `<plan_dir>/tickets.md`: set `status: done`, `pr: <url>` and `branch: <branch>` for this ticket. Flip the checkbox `[ ]` to `[x]`.
2. Invoke `plan-journal` with `action: commit`, `message: "done(<ticket_id>): <feature> — <pr-url>"`.

Then loop to Step 1. The next ticket's branch is chosen in Step 2; don't check out anything here.

## Finish

When no `pending` tickets remain:

1. Delete the sentinel file `<plan_dir>/.driver-active`.
2. `git checkout <BASE_BRANCH>` (skip if you worked only in worktrees).
3. Invoke `plan-journal log <feature>` and summarize the history.
4. Report to the user:
   - Total tickets shipped and their PR URLs, with each PR's base.
   - Merge order: independent PRs in any order; stacked PRs bottom-up (deleting a merged base branch lets GitHub retarget the next PR).
   - Drift summary: how many cosmetic/internal/additive patches landed.
   - Any ESCALATEs that had to be resolved manually.

## Decision shortcuts

- **"The ticket is done but the plan is stale"** → always patch the plan _before_ moving on. Stale plan → wrong tickets for the rest of the run.
- **"Reviewer and implementer disagree about scope"** → trust the reviewer; they see the actual diff, the implementer sees their intent.
- **"Two tickets could run in parallel"** → for now, serialize. Parallel is a future enhancement.
- **"The user edited the plan while I was running"** → detect via `plan-journal status`. If dirty with `manual:` edits, pause, re-ticketize (merge mode), and confirm before continuing.
- **"Something non-obvious"** → ESCALATE. Cheap to ask, expensive to guess wrong.

## What you never do

- Commit on behalf of the implementer without review and verification.
- Push to `main` / `master`, or push at all without the user's go-ahead.
- Merge PRs yourself.
- Delete the plan journal.
- Run tests or migrations against remote systems.
- Stop before every ticket is `done` (unless the user halts you or an unresolvable ESCALATE blocks progress).

## Optional: hook integration

A stop hook keyed on `<plan_dir>/.driver-active` lets the loop continue without the user typing "continue" between tickets. Claude Code: a `Stop` hook in `.claude/settings.json`. Cursor: a `stop` / `subagentStop` hook in `.cursor/hooks.json`. Without hooks, you'll pause between ticket iterations. That is acceptable.
