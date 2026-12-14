---
name: plan-ticketize
description: Generate a strict, machine-parseable tickets.md from an implementation plan at ._plans/<feature>/implementation.md. Use when the user asks to ticketize a plan, break a plan into tickets, or generate tickets for a feature plan. Also runs in merge mode to regenerate tickets without losing status/pr progress.
user-invocable: true
---

# Plan Ticketize

Convert a prose implementation plan into a strict, machine-parseable `tickets.md` that `plan-driver` can execute ticket-by-ticket.

**Asking the user**: where this skill says "ask", use `AskUserQuestion` in Claude Code or `AskQuestion` in Cursor.

**Argument**: path to a plan directory (e.g. `._plans/login-with-outlook`). If not provided, infer from the currently open `implementation.md` or list candidates under `._plans/` and ask.

## Contract

- **Input**: `._plans/<feature>/implementation.md` (required) and `research.md` (optional, used for context only).
- **Output**: Writes `._plans/<feature>/tickets.md`. Never modifies `implementation.md` or `research.md`.
- **Sibling skill**: `plan-journal` — call it to commit the new/updated `tickets.md` to the local plan git repo.

## Output Schema — LOCKED

`plan-driver` parses this strictly. Do not deviate.

```markdown
# Tickets — <Plan Title>

> Generated from [implementation.md](./implementation.md) on <YYYY-MM-DD>.
> Only `status`, `pr` and `branch` fields should be hand-edited. Regenerate via the `plan-ticketize` skill (merge mode preserves progress).

## Summary

- Total tickets: <N>
- Sizes: S=<x>, M=<y>, L=<z>
- <any notable splits/merges>

## Tickets

- [ ] **T1: <short imperative title>** (Phase 1)

  - scope: `path/a.ts`, `path/b.ts`
  - acceptance:
    - <bullet 1>
    - <bullet 2>
  - size: S
  - type: setup
  - depends_on: []
  - status: pending
  - pr: -
  - branch: -

- [ ] **T2: ...** (Phase 2)
  - ...
```

### Field rules

- `T<N>`: sequential integers starting at 1. When splitting a phase, use `T3a`, `T3b`, `T3c`.
- `title`: short imperative, ≤ 60 chars, no trailing period.
- `(Phase N)`: the source phase number in `implementation.md`. For splits, still reference the parent phase (e.g. `(Phase 3)` for both `T3a` and `T3b`).
- `scope`: comma-separated backticked paths. Pull from the plan's **File Map** table first; fall back to scraping file paths from the phase body. If the phase is pure setup with no files, use `scope: -`.
- `acceptance`: 1–3 bullets. Each must be independently verifiable. Synthesize from the phase body + the plan's "Testing Checklist" section when present.
- `size`:
  - `S` = ≤ 2 files or pure config/env changes, ~<50 LOC
  - `M` = 3–6 files, a coherent feature slice
  - `L` = > 6 files, cross-cutting, or touches data model + multiple consumers
- `type`: one of `setup | db | feat | refactor | ui | wiring | docs | test`. Used by the driver to pick commit-message prefixes.
- `depends_on`: list of `T<N>` this ticket requires. Infer from phase order + shared scope files + explicit references in the phase body ("after Phase 2…").
- `status`: always `pending` on fresh generation. In merge mode, preserve existing values.
- `pr`: always `-` on fresh generation. In merge mode, preserve.
- `branch`: always `-` on fresh generation; `plan-driver` records the ticket's git branch when it ships, so dependent tickets can stack on it. In merge mode, preserve.

## Steps

### 1. Resolve the plan directory

- If the user passed a path, use it.
- Else, prefer the currently open/recently viewed `implementation.md`.
- Else, glob `._plans/*/implementation.md` and, if exactly one, use it; if multiple, list them and ask the user which.
- If none, stop and tell the user.

### 2. Read and parse

Read `implementation.md` in full. Also read `research.md` if present (for context only, not for generating ticket content).

Identify:

- The plan title (first `#` heading).
- All `### Phase N` (or `## Phase N`) sections.
- The "File Map" / "New and Changed Files" table, if present.
- The "Testing Checklist" section, if present.

### 3. Segment into tickets

Each ticket maps to one PR, and **every PR must be scoped to one focused feature** so reviews stay small and fast.

Default: **one ticket per phase**. Override when:

- **Split a phase** if ANY of:

  - it bundles multiple features (e.g. adding exercises, daily workout, and progress summary APIs in one phase) — split into single-feature tickets in logical order with `depends_on` so each ticket/PR ships 1 feature as a stacked PR
  - it touches > 6 files of distinct concern
  - it mixes unrelated concerns (e.g. "add DB migration + update UI + write email client" in one phase)
  - it contains multiple independent acceptance bullets that could ship separately

  When splitting, propose the split to the user before writing, unless the split is obvious (e.g. a phase explicitly titled "2a." and "2b.").

- **Keep separate** (do not merge) even small adjacent phases — granular tickets make PRs reviewable. Only merge if the user explicitly asks.

### 4. Derive fields per ticket

For each ticket:

1. **scope**: first check the File Map for rows matching this phase; if not, extract backticked paths from the phase body.
2. **acceptance**: look for testable statements in the phase body ("X should…", "returns Y", "redirects to Z"). Cross-reference the Testing Checklist — map each checklist item to the phase that implements it and use it as an acceptance bullet. If acceptance is still empty or too vague, flag for user confirmation in step 6.
3. **size**: count distinct scope files + estimate LOC from snippets in the phase body.
4. **type**: infer from phase content — schema change → `db`, new UI → `ui`, glue code between modules → `wiring`, env/config → `setup`, etc.
5. **depends_on**: `T<N-1>` by default; add cross-dependencies when phase body references other phases or shares scope files with a non-adjacent phase.

### 5. Sanity-check against the repo

For every path in `scope`:

- If the file is expected to exist (modified, not created), check it resolves. Flag missing modified files.
- If the file is new (mentioned in a "New Files" table), that's fine.
- If a phase references paths that match neither existing files nor the "new files" list, flag as a possible typo.

Collect findings for step 6.

### 6. Confirm non-obvious decisions

Ask the user about anything that isn't clearly correct. Batch questions into a single form when possible. Ask about:

- Proposed phase splits.
- Tickets with unclear/empty acceptance.
- File path typos (offer: "fix to X", "leave as-is", "skip ticket").
- Ambiguous dependencies.

Do NOT ask about obvious things (e.g. Phase 1 being `type: setup`). Just do them and mention in the Summary.

### 7. Handle existing tickets.md — merge mode

If `tickets.md` already exists, run in merge mode:

1. Parse the existing file into `{T<N>: {title, scope, acceptance, status, pr, ...}}`.
2. Match newly generated tickets to existing ones by:
   - Exact `T<N>` match first.
   - Else, fuzzy match on `title` + `scope` overlap (≥ 50% of scope files shared).
3. For matches, **preserve**: `status`, `pr`, `branch`, and any manual edits to `acceptance` that don't contradict the new plan (if the plan clearly changed the acceptance, overwrite but flag in the diff summary).
4. Produce a diff summary:

   ```
   ## Ticketize diff
   - T4: scope changed (+src/lib/email/types.ts)
   - T7: NEW — wire provider-aware dispatcher
   - T9: removed (merged into T8)
   - T1..T3: unchanged
   ```

5. Show the diff to the user with options: `apply`, `apply-but-keep-removed-as-cancelled`, `cancel`. Wait for user choice before writing.

### 8. Write tickets.md

Write the file in a single write. Include the Summary block with sizing stats and any notable decisions from step 6.

### 9. Journal the change

Invoke the `plan-journal` skill (read its SKILL.md if not loaded) with:

- `action: commit`
- `message`: `"ticketize: <feature>"` for first run, or `"ticketize(merge): <feature> — <short summary>"` for merge mode.

If `plan-journal` isn't available, inline the fallback:

```bash
cd ._plans
if [ ! -d .git ]; then
  git init
  git config user.email "agent@local"
  git config user.name "plan-driver"
  git add -A
  git commit -m "baseline: initial plans"
fi
git add <feature>/tickets.md
git diff --cached --quiet || git commit -m "ticketize: <feature>"
```

Run from the repo root and be careful: `cd ._plans` only; never touch the outer repo's git.

### 10. Report

Tell the user:

- Path to the written `tickets.md`.
- Ticket count and size breakdown.
- Any open questions they deferred.
- Next step: `run the plan-driver skill on this plan`.

## Notes

- Never modify `implementation.md` or `research.md`. That's `plan-driver`'s job (drift patching).
- The output schema is a contract with `plan-driver`. Any change here requires a matching change there.
- Keep the skill idempotent: running it twice on the same plan should produce no change on the second run (merge mode, zero diff).
