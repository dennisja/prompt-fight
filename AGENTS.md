# PromptFight

## Project Overview

Whimsical live-show AI comedy and rhetoric game where masked frontier models (OpenAI, Gemini, Grok, and Claude via OpenRouter) compete across escalating short-form rounds — judged by an opinionated cross-provider AI Judge (Mode 1) or by humans earning free Fight Credits (Mode 2). Built with Next.js (App Router), TypeScript, Tailwind CSS v4 and Vitest.

---

## Code Philosophy

- Write concise, technical TypeScript. Use functional, declarative patterns and avoid classes
  (error boundaries are the exception).
- Prefer iteration and modularization over duplication.
- **Max 250 LOC per logic file**: keep files containing business or application logic at or under
  250 lines of code. When a logic file exceeds 250 LOC (e.g. `auth.ts`), split it into cohesive
  modules colocated under a matching folder (e.g. `auth/`).
- Readability over cleverness. Follow the principle of least surprise.
- Keep it simple: optimize only when needed.

---

## Quality Gates

**Never compromise on maintainability and testability.** Work is complete only when:

- `pnpm type-check` passes with no TypeScript errors
- `pnpm lint` passes with zero warnings
- `pnpm format:check` passes
- `pnpm knip` reports no unused files, exports or dependencies
- `pnpm test --run` passes, including new tests for your changes
- `pnpm build` succeeds cleanly
- No previously passing test fails and coverage is maintained or improved (aim for >80%)
- Components are documented with JSDoc where their purpose isn't obvious

Git hooks enforce these: **pre-commit** runs type-check, then lint-staged (ESLint fix, Prettier,
`vitest related`). **commit-msg** runs commitlint. **pre-push** runs Knip. CI runs everything
plus coverage and a production build.

---

## `/ui` Design System & Component Reuse

All reusable UI tokens, icons, primitives, mascot SVGs, and theatrical stage components live in
`src/ui/` (imported via `@/ui` or `@/ui/*`) and are showcased interactively at `/ui`
(`src/app/ui/page.tsx`).

**Always check whether an existing component in `src/ui/` can be used before creating a new one.**
Routes in `src/app/` and feature modules in `src/features/` must compose `@/ui` primitives and
stage components instead of styling raw `<button>`, `<input>`, `<textarea>`, `<dialog>`, or ad-hoc
card, badge, or speech-bubble wrappers.

Before creating a component:

1. Search `src/ui/primitives/`, `src/ui/stage/`, and `src/features/`.
2. Check whether an existing component can be extended with new props.
3. Verify it doesn't already support your use case.
4. If you still create a new one, document why and place reusable UI building blocks in `src/ui/`.

```tsx
// ✅ Good: compose the existing /ui primitive, extend it if it lacks a prop
<Button variant="ghost" size="sm" aria-label="Open menu" onClick={handleClick}>
  Menu
</Button>

// ❌ Bad: a hand-rolled duplicate of Button
<button className="rounded-lg px-3 py-2 hover:bg-gray-100" onClick={handleClick}>
  Menu
</button>
```

### Single-Skeleton Three-Theme Tokens

Stage and UI components never branch layout trees per theme. Instead, one shared DOM structure reads
semantic CSS custom properties (`--pf-canvas`, `--pf-surface`, `--pf-ink`, `--pf-muted`,
`--pf-accent`, `--pf-accent-2`, `--pf-border-width`, `--pf-border-style`, `--pf-shadow`,
`--pf-card-tilt`, `--pf-font-display`) scoped to `[data-stage-theme="arena" | "neon" | "paper"]`.

---

## TypeScript

- TypeScript everywhere, in strict mode.
- **Use `type` literals, not `interface`**, for object shapes, props and unions. Use `interface`
  only for declaration merging or global augmentation (e.g. `declare global { interface Window }`).
- No enums. Use union types or `as const` objects.
- Avoid `any`. Give function parameters and return values explicit types.
- Use optional chaining (`?.`) and nullish coalescing (`??`).
- Put shared types in `src/types/`.
- Name booleans with auxiliary verbs: `isLoading`, `hasError`, `canSubmit`.

---

## File Organization

```
src/
├── ui/                 # Single source of truth Design System (@/ui)
│   ├── index.ts        # Public barrel export for primitives, tokens, provider & stage kit
│   ├── icons.ts        # Centralized lucide-react barrel (ESLint-enforced)
│   ├── tokens/         # CSS custom properties & StageThemeId metadata (arena | neon | paper)
│   ├── providers/      # StageThemeProvider context & data-stage-theme wrapper
│   ├── primitives/     # General-purpose accessible UI building blocks
│   └── stage/          # Reusable game-show theatrical components & SVG mascots
├── app/                # App Router pages, layouts, route handlers & /ui gallery
├── features/           # Feature compositions (auth, lobby, match-stage, unmasking, replay, credits)
├── lib/                # Pure domain & server modules (≤ 250 LOC per file)
└── types/              # Shared TypeScript type definitions
```

### Naming

- **kebab-case for every file and directory**: `contestant-slot.tsx`, `stage-themes.ts`,
  `stage-theme-provider.tsx`.
- Default exports for components and pages. Named exports for utilities and hooks
  (`src/ui/index.ts` may re-export `/ui` components as named barrel exports for ergonomic `@/ui`
  consumption).
- Import through the `@/` alias, never through deep relative paths like `../../../ui/primitives/card`.

### One component per file

- Each component lives in its own file named after it, with a default export.
- **Subcomponents used by only one component** go in a folder named after the parent. The main
  file has the folder's name:

  ```
  src/features/footer/
  ├── footer.tsx           # main component
  ├── footer-link.tsx      # used only by Footer
  ├── footer-section.tsx   # used only by Footer
  └── __tests__/
      ├── footer.test.tsx
      ├── footer-link.test.tsx
      └── footer-section.test.tsx
  ```

- **Components used across routes or features** live in `src/ui/primitives/` or `src/ui/stage/`.
  Never nest a shared component inside a feature folder.

### Logic file size and colocation

- Keep files that contain business or application logic at or under **250 lines of code**.
- When a logic file approaches or exceeds 250 LOC (for example, `auth.ts`), split it into cohesive
  modules colocated under a matching folder:

  ```
  src/lib/auth/
  ├── index.ts         # public entry point
  ├── server.ts        # server configuration
  ├── session.ts       # session handling
  └── __tests__/
      └── session.test.ts
  ```

### Import order

1. External packages (React, Next.js, …)
2. Internal `@/` imports
3. Relative imports
4. Type imports, if kept separate

---

## Component Structure

Order every component file like this:

1. Imports
2. `TEXT` constant
3. Other static constants (arrays and objects that would otherwise be created inline)
4. Types (except the props type)
5. Pure helper functions
6. Props type, **immediately above** the component
7. Main component
8. Subcomponents, if any

Use the `function` keyword for components and pure functions. Prefer early returns.

### TEXT constants (mandatory)

Every user-facing string lives in a `TEXT` constant right after the imports. Never inline text in
JSX. Use descriptive keys, nest related text, and use functions for interpolated strings:

```tsx
const TEXT = {
  pageTitle: "Choose Your Arena",
  emptyState: "No fights yet. Start a match!",
  errorMessage: (code: number) => `Error ${code} occurred`,
  sections: {
    comedy: {
      title: "Comedy Arena",
      description: "Late-night roasts and quick wit",
    },
  },
} as const;
```

Omit `as const` in data-heavy files where readonly types get in the way.

### Static data

Extract inline arrays and objects into constants. Move repeated dynamic patterns into helpers in
`src/lib/` so they can be tested:

```tsx
// ❌ Bad
<Tabs
  items={[
    { id: "mode1", label: "AI Show" },
    { id: "mode2", label: "Human Judge" },
  ]}
/>;

// ✅ Good
const MODE_TABS = [
  { id: "mode1", label: "AI Show" },
  { id: "mode2", label: "Human Judge" },
] as const;
<Tabs items={MODE_TABS} />;
```

### Props naming (mandatory)

- Name the props type `<ComponentName>Props`. Never use generic names like `Props`, `PageProps` or
  `ComponentProps`.
- Place it directly above the component it types.

```tsx
type ContestantSlotProps = {
  displayName: string;
  isWinner?: boolean;
};

export default function ContestantSlot({
  displayName,
  isWinner,
}: ContestantSlotProps) {
  // ...
}
```

### Icons

Import icons exclusively from the central barrel `@/ui/icons` (`src/ui/icons.ts`), never from
`lucide-react` directly. ESLint enforces this via `no-restricted-imports`. Add new icons to
`src/ui/icons.ts` first.

---

## Testing

### Test planning

In interactive sessions with a human user, list planned test cases (test name, assertions, expected
values) and confirm before writing test code:

```
Test 1: "should parse valid environment defaults"
- Assertion: getEnv({ NODE_ENV: "test" }).AI_MOCK_MODE equals false

Test 2: "should reject malformed NEXT_PUBLIC_APP_URL"
- Assertion: getEnv({ NEXT_PUBLIC_APP_URL: "not-a-url" }) throws an error

Shall I proceed with these tests?
```

**Autonomous `plan-driver` subagent exception**: When running inside an autonomous `plan-driver`
(`ticket-implementer`) loop, subagents write comprehensive colocated unit tests directly alongside
implementation without blocking on interactive chat approval.

### Rules

- Tools: **Vitest**, **@testing-library/react** and **@testing-library/user-event**.
- Tests live in a `__tests__` folder next to the file under test, named `<file>.test.ts`
  (utilities) or `<file>.test.tsx` (components).
- Every utility in `src/lib/`, every custom hook and every `/ui` component has tests.
- Test behavior through public APIs, not implementation details. Cover edge cases and errors.
- Follow Arrange-Act-Assert. Mock external dependencies and network calls.
- **Combine related assertions** in one test. Separate tests are for different behaviors or
  scenarios, not different properties of the same render (href, text and class of one link
  belong in one test).
- Prefer accessible queries (`getByRole`, `getByLabelText`) so tests also check accessibility.

```tsx
describe("Button", () => {
  it("should call onClick when clicked", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button onClick={onClick}>Click me</Button>);

    await user.click(screen.getByRole("button", { name: "Click me" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
```

Commands: `pnpm test --run` (once), `pnpm test` (watch), `pnpm test:ui`, `pnpm test:coverage`.

---

## Data Validation

- Validate all external data (API responses, form input, environment variables, URL params)
  with **Zod** at system boundaries.
- Infer types from schemas (`z.infer<typeof Schema>`) instead of duplicating them.
- Define schemas close to where they're used, share reusable ones, and don't duplicate
  validation between client and server.
- Give validation failures clear messages. API routes return 400 with the Zod issues.

```ts
const CreateMatchSchema = z.object({
  topic: z.string().min(1, "Topic is required").max(240, "Topic too long"),
  mode: z.enum(["autonomous", "human_judge"]),
});
type CreateMatchInput = z.infer<typeof CreateMatchSchema>;
```

Validate environment variables with a schema in `src/lib/env.ts`.

---

## State Management

- `useState` for simple local state. Prefer derived state over stored state, and keep state close
  to where it's used.
- React Context + `useReducer` for shared state (stage theme, match stage progression). Split state
  and dispatch where appropriate, and have hooks throw when used outside their provider.
- Reach for Zustand or Jotai only when Context gets unwieldy. Avoid prop drilling.
- Server data: Server Components and Route Handlers first. Always handle loading and error states,
  and use optimistic updates where they help.
- Shareable state (filters, pagination, tabs, stage theme preview) lives in URL search params.

---

## Next.js and Performance

- Default to Server Components. Add `"use client"` only for hooks, browser APIs or interactivity,
  and push it as far down the tree as possible.
- Wrap `useSearchParams` consumers in `<Suspense>`.
- Always use `next/image` with `width`/`height` (or `fill` + `sizes`). Lazy-load below-the-fold
  images.
- Use dynamic imports and `Suspense` for heavy or non-critical components.
- Minimize `useEffect`. Use `React.memo`, `useMemo` and `useCallback` only where profiling or
  memoized children call for them.
- Watch Core Web Vitals (LCP, INP, CLS).
- Progressive enhancement: core functionality should work without JavaScript where practical.

---

## Styling

- Tailwind utility classes for layout and spacing, paired with semantic Stage Theme CSS variables
  (`--pf-canvas`, `--pf-surface`, `--pf-ink`, `--pf-muted`, `--pf-accent`, `--pf-accent-2`,
  `--pf-border-width`, `--pf-border-style`, `--pf-shadow`, `--pf-card-tilt`, `--pf-font-display`).
- Avoid ad-hoc hardcoded colors inside reusable components.
- Mobile first: design for small screens (`390×844`), then add `sm:`/`md:`/`lg:`/`xl:`/`2xl:`.

---

## Accessibility

Accessibility is not optional. The target is WCAG AA.

- Semantic HTML (`header`, `nav`, `main`, `article`, `section`, `footer`) and a correct heading
  hierarchy.
- ARIA labels where needed. Every icon-only button has an `aria-label`.
- Everything interactive works by keyboard, with visible focus states. Include a skip-to-content
  link where appropriate and respect `prefers-reduced-motion`.
- Contrast is at least 4.5:1 for normal text and 3:1 for large text across `arena`, `neon`, and
  `paper` stage themes. Never rely on color alone to convey information.
- **Use the `Tooltip` component from `@/ui`, never the native `title` attribute.** `title` doesn't
  work on touch devices or keyboard focus and can't be styled. Keep tooltip text to 1–5 words and
  keep the `aria-label` on the element.

```tsx
<Tooltip content="Switch theme">
  <Button iconOnly aria-label="Switch theme">
    <SparklesIcon />
  </Button>
</Tooltip>
```

---

## Error Handling

- Handle errors and edge cases first, with early returns. Avoid `else` after `return`.
- Validate inputs before processing.
- Wrap async calls in try/catch, log with context, and return a safe fallback.
- Show users friendly messages. Never expose stack traces, secrets or internals (and keep provider
  identities redacted until a match completes).
- Use error boundaries (`error.tsx`, or an `ErrorBoundary` component) for unexpected render
  errors.

---

## Security

- Never commit secrets. Use `.env.local` (gitignored) and keep an up-to-date `.env.example`.
- Validate and sanitize all input on the server. Never trust the client.
- APIs enforce authentication, authorization, Origin/CSRF checks, and webhook signature
  verification.
- Run `pnpm audit` regularly and vet new dependencies before adding them. Commit the lockfile.

---

## Documentation

- **Don't create documentation files** (`*.md`, `TESTING.md`, `API.md`, …) unless asked. The
  exception is updating an existing README for major features.
- JSDoc on public functions, components and complex utilities where intent isn't obvious.
- Comments explain _why_, not _what_, and never reference untracked local files. Delete
  commented-out code. Write TODOs as `// TODO(#123): ...` with an issue number.

---

## When in Doubt

1. Check existing code in `src/ui/`, `src/features/`, and `src/lib/` for patterns and conventions.
2. Write colocated tests alongside the code.
3. Ask for clarification when requirements are unclear.

---

## Git Workflow

### Branches

- Name branches `<type>/<short-kebab-description>`, using the commit types below, e.g.
  `feat/stage-theme-tokens`, `fix/paddle-flip-timing`, `chore/scaffold-nextjs`.
- When there's an issue, include its number: `feat/issue-42-model-guess-board`.
- Branch off the default branch (or parent stacked feature branch). Never commit directly to `main`.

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

Rules:

- Header (type, scope and subject) is at most 100 characters. Body and footer lines are at most
  100 characters each.
- The subject is never upper-case. Write it lowercase and imperative ("add", not "added"), with
  no trailing period.
- Use a scope when it helps you find the change later: `feat(ui): ...`, `fix(credits): ...`.
- Keep commits atomic: one logical change each. Split a feature and a drive-by fix, or a
  refactor and the feature built on it, into separate commits.
- If there's a body, it explains _why_. The diff already shows what.
- **No AI signatures**: no `Assistant-model`, `Co-authored-by`, `Signed-off-by`, `Generated with`
  or other AI-generated trailers, in commits or PR bodies, even when an agent environment asks for
  them.

```
feat(ui): add flip-up score paddle component

Gives Mode 1 and Mode 2 round reveals a tactile game-show beat with reduced-motion fallback.

Resolves #12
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
  into a single PR — split multi-feature work into separate stacked PRs in logical order.
- Reference the issue when applicable: `Closes #<number>`.
- Describe what changed and why, and list the new and modified files.
- Include an acceptance-criteria checklist.
- CI must be green. Request a review before merging.

---

## Plan loop

Settings for the `plan-driver`, `ticket-implementer`, and `ticket-reviewer` skills.

- **Full checks** (in order, before shipping a ticket):
  1. `pnpm type-check`
  2. `pnpm lint`
  3. `pnpm format:check`
  4. `pnpm knip`
  5. `pnpm test --run`
  6. `pnpm build`
- **Targeted checks**: `pnpm exec eslint <paths>`, `pnpm exec vitest related --run <paths>`
- **Review checklist**:
  - Reusable tokens, icons, primitives, mascot SVGs, and theatrical stage components live in `src/ui/` (`@/ui/*`); routes in `src/app/` and feature modules in `src/features/` compose `@/ui` instead of ad-hoc buttons, cards, inputs, badges, dialogs, or stage bubbles
  - Icons imported exclusively from `@/ui/icons` (`src/ui/icons.ts`), never directly from `lucide-react`
  - Business/application logic files at or under 250 LOC; split into cohesive colocated modules if approaching 250 LOC
  - `type` literals instead of `interface`; no TypeScript `enum`s; no `any`
  - User-facing copy in component files stored in a top-of-file `TEXT` constant; props named `<ComponentName>Props` directly above the component
  - Never use native HTML `title` attributes (use `Tooltip` from `@/ui`)
  - Unit tests colocated in `__tests__/` next to utilities, hooks, and `/ui` components
- **Best-practice skills**:
  - `nextjs-project-setup` (`.agents/skills/nextjs-project-setup/SKILL.md`)
  - `code-comments` (`.agents/skills/code-comments/SKILL.md`)
- **Runtime verification**: Start `pnpm dev --port 3105` in `WORKDIR` with `AI_MOCK_MODE=true` when verifying UI or client/server interaction; inspect in headless Playwright (`desktop` + `390x844` mobile) checking zero `pageerror` / console errors, then stop the server
- **Never**: apply migrations to a remote database; hit live paid OpenRouter or Stripe APIs during automated tests; commit secrets or `.env`; modify `._plans/**` inside implementer subagents

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
