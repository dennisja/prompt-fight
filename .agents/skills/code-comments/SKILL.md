---
name: code-comments
description: Enforces brief "why not what" code comments across every language and rejects references to files that aren't committed to version control. Use whenever writing, editing, or reviewing a comment — block comment, docstring, JSDoc, inline `//` note — or when adding a comment above new code the agent is producing.
---

# Code Comments

Apply these rules to every comment the agent writes or edits, in any language.

## Rules

1. **Be brief.** One or two short sentences. If a comment needs a paragraph, restructure the code instead.
2. **Explain WHY, not WHAT.** Assume the reader can read the code. Only comment when the note captures intent, trade-offs, invariants, gotchas, or constraints the code itself cannot convey.
3. **Never reference files that aren't committed to version control.** No pointers to implementation plans, design mockups, chat transcripts, agent-transcript paths, personal notes, local docs folders, Cursor/Claude session artefacts, or Notion pages that don't live in the repo. Those become dead links for anyone else. If a comment needs the reasoning that lived in one of those files, inline the reasoning in the comment itself, without the pointer.
4. **No narration.** Delete comments that restate the next line (`// Import the module`, `// Increment counter`, `// Return the result`, `// Handle the error`).
5. **No decorative dividers.** No `// ===== SECTION =====` banners. Use file structure instead.
6. **Prefer good names over comments.** A well-named helper, variable, or type usually replaces the comment it would need.

## Decision — is a comment warranted?

Ask, in order:

- Would a mid-level engineer reading this in six months know **why** the code exists just from reading it?
  - Yes → no comment.
  - No, and the WHY is non-obvious → write one brief sentence.
- Does the comment point at a file, URL, or path that is **not tracked by git** in this repo?
  - Yes → strip the pointer. Either drop the comment entirely or inline the reasoning without the reference.

## Examples

### Good — captures intent the code cannot

```ts
// Reset the last test result whenever the expression changes so a stale
// preview doesn't stick around after the user edits it.
useEffect(() => {
  setTestRunResult(null);
}, [expression]);
```

```ts
// Keep the callback in a ref so the "reset on close" effect doesn't re-fire
// whenever the consumer passes a new inline function.
const onTestResultRef = useRef(onTestResult);
```

### Good — flags a non-obvious constraint

```ts
// The server accepts custom date tokens (`{today}`, `{week}`) that this
// client-side parser doesn't know, so validation here only warns.
```

### Bad — narrates the code

```ts
// Set the test run result to null
setTestRunResult(null);
```

Fix: delete the comment.

### Bad — references a non-committed doc

```ts
/**
 * Solid border, no gradient (see `._docs/redesign/mockup-notes.md`).
 */
```

Fix — inline the reasoning, drop the pointer:

```ts
/**
 * Solid border, no gradient. Gradients are reserved for promotional surfaces.
 */
```

### Bad — decorative

```ts
// ==========================================================
// SECTION: helpers
// ==========================================================
```

Fix: delete. Move helpers to a separate file if grouping matters.

## When editing existing comments

- Trim verbose comments to a single "why" sentence.
- Delete narration.
- Strip references to files not tracked by git in this repo.
- Leave alone: TODOs with issue links, license headers, `// eslint-disable-…`, `// @ts-expect-error <reason>`, and any comment a tool (linter, type checker, framework) reads.

## What this skill does NOT cover

Commit messages, PR descriptions, changelog entries, and documentation files are out of scope — this skill is for code comments only.
