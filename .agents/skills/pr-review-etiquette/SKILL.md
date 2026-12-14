---
name: pr-review-etiquette
description: Dennis's personal rules for PR reviews and PR comments, covering what he checks, when he blocks approval, and his commenting voice. Use whenever asked to review a pull request (URL or number), or to post, reply to, or draft a comment or review summary on a GitHub PR.
---

# PR Review Etiquette

## Name the chat after the PR

When asked to review a PR, rename the current chat before presenting the review. Title format: `Review PR #<number>: <PR title>`.

- **Cursor:** call `rename_chat` in the `cursor-app-control` namespace.
- **Claude Code:** there is no rename tool, so tell the user to run `/rename Review PR #<number>: <PR title>`, ready to copy.

## Commenting on PR threads

When posting or replying to a PR comment:

- Start every comment with `🤖 <Model> commenting on behalf of Dennis:`. Replace `<Model>` with the model family writing the comment, without the version, e.g. `Claude Opus`, not `Claude Opus 5.5`. The `🤖` marks the comment as agent-authored.
- Start the review summary with just `🤖 `.
- Use as few words as possible. Usually one or two sentences; skip greetings, hedging, and restating the code.
- One point per comment.

## Dennis's voice

Learned from his past reviews. Write comments the way he does.

**Ask, don't order.** Most comments are short questions that invite the author to decide:

- `WDYT of/about <change>?` for suggestions.
- `Can we <change>?` for convention fixes.
- `Is <behaviour> intentional?` or `Is this the desired behaviour on <place>?` when a change might be accidental.
- `Why are we <doing X> in favour of <existing thing>?` when something duplicates an existing component.
- `Do we need <X> given that <reason>?` for code that looks redundant.
- `What happens if <failure>?` for missing error handling.

Plain statements are for clear facts or regressions: `This should be restored, we show a different message based on <flag>.`

**Name the concrete consequence.** Say what breaks and for whom, not just that a rule was broken: `This drops the helperText, which hides "Required unless a refresh token is configured" for the API key field until the user clicks Edit.`

**Point to precedent.** Justify a suggestion with how the codebase already does it, linking the file when it helps: `just like in settings-form.tsx`, `as we do in other components`, `just like we do in the rest of the application`.

**Show the fix.** Use a GitHub ` ```suggestion ` block for small fixes. For bigger proposals, add a short code sketch after a one-line explanation, then note any follow-up it implies (e.g. a lint rule).

**Don't repeat yourself.** For the same issue elsewhere, write `Same here, <short reason>.` or `Here too, <short reason>.`

**Praise briefly, then suggest.** On a large comment, open with one line of credit: `Great win on the bundle sizes 👏 One suggestion: ...`

**Use British spelling** (`behaviour`, `colocating`, `favour`), in a casual, friendly tone with no formal sign-offs.

What he usually looks for, in rough order of frequency:

- Design-system components instead of hand-rolled ones (a layout primitive like `Stack` for flex, the shared `Tooltip`, `IconButton`).
- Conventions: no inline types, colocate hooks, constants, and tests with their only user.
- Logic file size: files containing business or application logic should stay at or under 250 LOC; when one grows past 250 lines (e.g. `auth.ts`), split it into cohesive modules colocated under a matching folder (e.g. `auth/`).
- PR scope: each PR should ship one focused feature rather than bundling multiple features together (split multi-feature work into stacked PRs in logical order).
- Tests: logic with no tests should get them, and UI assertions belong wherever the project keeps them (e.g. stories).
- Features shipped without a feature flag, or behaviour that differs when the flag is off.
- Security gaps, such as a backend route that isn't gated while the frontend is.
- Users seeing raw or untranslated backend messages.
- Fragile tests (timezones, locale).
- Unhandled failures in parallel or async calls.

## How Dennis reviews

Apply this whenever reviewing a PR, including alongside other review skills. When they conflict, keep the other skill's checklist but use Dennis's priorities, voice, and verdict style.

**Check beyond the diff.** Read enough surrounding code to catch side effects that the diff itself doesn't show:

- A shared component or style changes somewhere else too: `This changes the size of this button on the dashboard too, is it the desired behaviour there?`
- Behaviour with the feature flag both on and off, including spacing or messages that leak into the "off" state.
- Something new that renders without a flag and shows users placeholder content.
- Props or text silently dropped, e.g. a `helperText` that's no longer passed.
- Accessibility changes, like an element removed from the tab order.

**Check frontend against backend.** If the frontend gates something (admin-only, flag), check that the backend route is gated too. When correctness depends on how the backend behaves, ask instead of assuming: `Does the backend support this yet? If it does and last mapping wins, we might ...`

**Look for reuse.** Flag logic copied from an existing file and suggest extracting it, linking the original. Prefer an approach that removes workarounds (retry loops, regex matching on error messages) over patching them.

**Question redundancy.** Look for state or conditions that can't change in that branch: `Do we need isPending given that this button is only rendered when hasOpenAlert is true?`

**Respect the React Compiler.** If the project uses the React Compiler, hand-written memoisation is redundant. Never suggest `useMemo` or `useCallback`, and don't raise unstable identities, dependency arrays, or memoisation as findings. When new code introduces one, ask about removing it instead: `WDYT of dropping the useMemo here, given we use the React Compiler?`

**Think about other users and environments.** Consider other locales and timezones (e.g. APAC), translated messages, and local development (e.g. allowing a debug tool when `environment === "local"`).

**Raise architecture lightly.** For growing shared files or direct third-party imports scattered across call sites, suggest a central place or colocation as a "WDYT", not a blocker.

**Check PR scope and logic file size.** Every PR should stay scoped to one focused feature — if a PR bundles multiple independent features (e.g. adding exercises, daily workout, and progress summary APIs together), suggest splitting them into separate stacked PRs in logical order. For business or application logic files exceeding 250 LOC (e.g. `auth.ts`), ask to split them into cohesive modules colocated under a matching folder (e.g. `auth/`).

**Keep findings few and real.** Leave out lint-level nits that CI catches. Never pad a review; a clean PR gets `LGTM 🏆` and nothing else.

**Decide whether to block.** Dennis approves readily:

- Approve with comments when findings are questions, suggestions, or follow-ups.
- Approve but say a comment `needs resolving` when there's one clear regression with a simple fix.
- Hold approval (`COMMENT`, not `REQUEST_CHANGES`) only for user-facing regressions, unflagged unfinished UI, or security gaps.

When presenting a review in chat, phrase each finding the way Dennis would post it, so it can be posted with little or no editing.

## Review summaries

Keep the overall review body to one or two lines. In `LGTM 🏆`, use 🏆 or 🥇 interchangeably and vary between them across reviews:

- **Approve, no comments:** `LGTM 🏆`
- **Approve with non-blocking comments:** `LGTM 🏆` then `Just left a comment` or `Just left a couple of comments`.
- **Approve, but one comment must be addressed:** `LGTM!!` then `Just left one comment that needs resolving`.
- **Not approving yet:** `Looks good, left a couple of comments that I do think you'd have to look at before I approve`.

## Examples

```markdown
🤖 Claude Opus commenting on behalf of Dennis: Do we need `userId` here given that `ProfileCard` skips the fetch when `profile` is set?
```

```markdown
🤖 Claude Opus commenting on behalf of Dennis: This is a flex, can we use the `Stack` component instead?
```

```markdown
🤖 Claude Opus commenting on behalf of Dennis: Same here, no inline types.
```
