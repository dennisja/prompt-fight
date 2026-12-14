# {{PROJECT_NAME}}

## Project Overview

{{PROJECT_DESCRIPTION}} Built with Next.js (App Router), TypeScript, Tailwind CSS and Vitest.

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
- No previously passing test fails and coverage is maintained or improved (aim for >80%)
- Components are documented with JSDoc where their purpose isn't obvious

Git hooks enforce these: **pre-commit** runs type-check, then lint-staged (ESLint fix, Prettier,
`vitest related`). **commit-msg** runs commitlint. **pre-push** runs Knip. CI runs everything
plus coverage and a production build.

---

## Component Reuse

**Always check whether an existing component can be used before creating a new one.**

Before creating a component:

1. Search `src/components/`.
2. Check whether an existing component can be extended with new props.
3. Verify it doesn't already support your use case.
4. If you still create a new one, document why.

```tsx
// ✅ Good: use the existing component, extend it if it lacks a prop
<Button variant="ghost" size="sm" aria-label="Open menu" onClick={handleClick}>
  Menu
</Button>

// ❌ Bad: a hand-rolled duplicate of Button
<button className="rounded-lg px-3 py-2 hover:bg-gray-100" onClick={handleClick}>
  Menu
</button>
```

A custom component is justified when the existing one lacks critical features (e.g. ARIA
support), the styling is fundamentally different, the purpose is unique, or reuse would need
excessive workarounds. Then document why, consider enhancing the existing component instead, and
fully test and type the new one.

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
├── app/          # App Router pages and layouts
├── components/   # Reusable UI components
├── contexts/     # React contexts
├── lib/          # Utilities and helpers
└── types/        # Shared type definitions
```

### Naming

- **kebab-case for every file and directory**: `post-card.tsx`, `date-utils.ts`,
  `theme-context.tsx`.
- Default exports for components and pages. Named exports for utilities and hooks.
- Import through the `@/` alias, never through deep relative paths like `../../../components/card`.

### One component per file

- Each component lives in its own file named after it, with a default export.
- **Subcomponents used by only one component** go in a folder named after the parent. The main
  file has the folder's name:

  ```
  src/components/footer/
  ├── footer.tsx           # main component
  ├── footer-link.tsx      # used only by Footer
  ├── footer-section.tsx   # used only by Footer
  └── __tests__/
      ├── footer.test.tsx
      ├── footer-link.test.tsx
      └── footer-section.test.tsx
  ```

- **Components used by several others** live directly in `src/components/`. Never nest a shared
  component inside another component's folder.

### Logic file size and colocation

- Keep files that contain business or application logic at or under **250 lines of code**.
- When a logic file approaches or exceeds 250 LOC (for example, `auth.ts`), split it into cohesive
  modules colocated under a matching folder:

  ```
  src/lib/auth/
  ├── index.ts         # public entry point
  ├── session.ts       # session handling
  ├── tokens.ts        # token verification
  └── __tests__/
      ├── session.test.ts
      └── tokens.test.ts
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
  pageTitle: "Coding Posts",
  emptyState: "No posts yet. Check back soon!",
  errorMessage: (code: number) => `Error ${code} occurred`,
  sections: {
    coding: { title: "Coding", description: "Technical articles" },
  },
} as const;
```

Omit `as const` in data-heavy files where readonly types get in the way.

### Static data

Extract inline arrays and objects into constants. Move repeated dynamic patterns into helpers in
`src/lib/` so they can be tested:

```tsx
// ❌ Bad
<Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Posts" }]} />;

// ✅ Good
const BREADCRUMB_ITEMS = [
  { label: "Home", href: "/" },
  { label: "Posts" },
] as const;
<Breadcrumb items={BREADCRUMB_ITEMS} />;
```

### Props naming (mandatory)

- Name the props type `<ComponentName>Props`. Never use generic names like `Props`, `PageProps` or
  `ComponentProps`.
- Place it directly above the component it types.

```tsx
type PostCardProps = {
  post: Post;
  featured?: boolean;
};

export default function PostCard({ post, featured }: PostCardProps) {
  // ...
}
```

### Icons

Import icons only from the central barrel `@/components/icons`, never from the icon library
directly. ESLint enforces this. Add new icons to the barrel first.

---

## Testing

### Test plan first (mandatory)

Before writing any test code:

1. List every test case you plan to write.
2. For each case give the test name, the assertions and the expected values.
3. Present the plan to the user and **wait for approval**.
4. Write the tests only after approval.

```
Test 1: "should format valid ISO date correctly"
- Assertion: formatDate('2024-01-15') equals 'January 15, 2024'

Test 2: "should handle invalid date input"
- Assertion: formatDate('invalid') equals 'Invalid date'

Shall I proceed with these tests?
```

### Rules

- Tools: **Vitest**, **@testing-library/react** and **@testing-library/user-event**.
- Tests live in a `__tests__` folder next to the file under test, named `<file>.test.ts`
  (utilities) or `<file>.test.tsx` (components).
- Every utility in `src/lib/`, every custom hook and every shared component has tests.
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
const CreatePostSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title too long"),
  tags: z.array(z.string()).min(1).max(10),
  published: z.boolean().default(false),
});
type CreatePostInput = z.infer<typeof CreatePostSchema>;
```

Validate environment variables with a schema at startup.

---

## State Management

- `useState` for simple local state. Prefer derived state over stored state, and keep state close
  to where it's used.
- React Context + `useReducer` for shared state (theme, preferences, global UI). Split state and
  dispatch into separate contexts, and have hooks throw when used outside their provider.
- Reach for Zustand or Jotai only when Context gets unwieldy. Avoid prop drilling.
- Server data: Server Components and Server Actions first. Use React Query or SWR for client-side
  caching. Always handle loading and error states, and use optimistic updates where they help.
- Shareable state (filters, pagination, tabs) lives in URL search params.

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
- Progressive enhancement: core functionality should work without JavaScript.

---

## Styling

- Tailwind utility classes for all styling. Avoid inline styles.
- Use the project's theme tokens ({{THEME_TOKENS}}), not ad-hoc colors.
- Always include `dark:` variants, and `print:` variants where print output matters.
- Mobile first: design for small screens, then add `sm:`/`md:`/`lg:`/`xl:`/`2xl:`.

---

## Accessibility

Accessibility is not optional. The target is WCAG AA.

- Semantic HTML (`header`, `nav`, `main`, `article`, `section`, `footer`) and a correct heading
  hierarchy.
- ARIA labels where needed. Every icon-only button has an `aria-label`.
- Everything interactive works by keyboard, with visible focus states. Include a skip-to-content
  link.
- Contrast is at least 4.5:1 for normal text and 3:1 for large text, in both light and dark mode.
  Never rely on color alone to convey information.
- **Use the `Tooltip` component, never the native `title` attribute.** `title` doesn't work on
  touch devices or keyboard focus and can't be styled. Keep tooltip text to 1–5 words and keep the
  `aria-label` on the element.

```tsx
<Tooltip content="Search">
  <Button iconOnly aria-label="Search">
    <SearchIcon />
  </Button>
</Tooltip>
```

---

## Error Handling

- Handle errors and edge cases first, with early returns. Avoid `else` after `return`.
- Validate inputs before processing.
- Wrap async calls in try/catch, log with context, and return a safe fallback.
- Show users friendly messages. Never expose stack traces, secrets or internals.
- Use error boundaries (`error.tsx`, or an `ErrorBoundary` component) for unexpected render
  errors.

---

## Security

- Never commit secrets. Use `.env.local` (gitignored) and keep an up-to-date `.env.example`.
- Validate and sanitize all input on the server. Never trust the client.
- APIs use HTTPS, authentication and authorization, CSRF protection for forms, and rate limiting.
- Run `pnpm audit` regularly and vet new dependencies before adding them. Commit the lockfile.

---

## Documentation

- **Don't create documentation files** (`*.md`, `TESTING.md`, `API.md`, …) unless asked. The
  exception is updating an existing README for major features.
- JSDoc on public functions, components and complex utilities.
- Comments explain _why_, not _what_. Delete commented-out code. Write TODOs as
  `// TODO(#123): ...` with an issue number.

---

## When in Doubt

1. Check existing code for patterns and conventions.
2. Write tests first or alongside the code (after the plan is approved).
3. Ask for clarification when requirements are unclear.
