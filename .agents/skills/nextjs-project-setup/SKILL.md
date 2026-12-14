---
name: nextjs-project-setup
description: Scaffold a new Next.js (App Router, TypeScript, Tailwind) project, or retrofit an existing one, with Dennis's frontend quality gates (Prettier, ESLint, Vitest + Testing Library, Knip, Husky + lint-staged, commitlint, GitHub Actions CI) and write his coding, testing and commit conventions into the project's AGENTS.md. Use when the user asks to create, bootstrap or start a Next.js app, or to add quality gates, git hooks, commit linting or project conventions to a Next.js repo.
user-invocable: true
---

# Next.js Project Setup

Sets up a Next.js project so every change goes through the same gates: type-check, lint, format,
related tests on commit, conventional commit messages, unused-code checks on push, and the full
suite plus a production build in CI. Then it writes the conventions agents and humans follow into
`AGENTS.md`.

Files in this skill:

- [templates/](templates/): config files to copy into the project (mapping in step 4).
- [references/conventions.md](references/conventions.md): the `AGENTS.md` template (code style,
  components, testing, accessibility, error handling, security).
- [references/commits.md](references/commits.md): branch, commit, hook and PR conventions. It is
  appended to `AGENTS.md` and enforced by `templates/commitlintrc.json`.

## 1. Gather inputs

Ask only for what you can't infer:

- **Project name and directory.** For an existing repo, use the current directory.
- **New or existing.** Existing repos skip step 2. Read their current configs before
  overwriting anything and merge rather than replace when they hold project-specific rules.
- **Package manager.** Default to `pnpm`. The commands below use it. Swap `pnpm exec` for
  `npx` / `yarn` / `bunx` if the user picks another.
- **Icon library.** If the project will use one (e.g. `lucide-react`), keep the centralized-icons
  rule in step 4. Otherwise drop it.
- **Extra commit types.** Some projects add their own (e.g. `content` for a blog). Default: none.

## 2. Scaffold (new projects only)

```bash
pnpm create next-app@latest <name> --typescript --tailwind --eslint --app --src-dir \
  --import-alias "@/*" --use-pnpm
cd <name>
```

Then make sure `tsconfig.json` has `"strict": true` and `"paths": { "@/*": ["./src/*"] }`, and set
`"packageManager"` in `package.json` (run `pnpm --version` to get the version). CI's pnpm setup reads it.

## 3. Install dependencies

```bash
pnpm add zod
pnpm add -D prettier eslint @eslint/js typescript-eslint eslint-plugin-react \
  eslint-plugin-react-hooks husky lint-staged @commitlint/cli @commitlint/config-conventional \
  knip vitest @vitest/coverage-v8 @vitest/ui @vitejs/plugin-react jsdom \
  @testing-library/react @testing-library/dom @testing-library/jest-dom \
  @testing-library/user-event
```

Install the latest versions. Don't pin to old majors.

## 4. Copy the templates

The templates have no leading dots so skill installers don't skip them. Copy each one to its
target path:

| Template                                     | Target                                        |
| -------------------------------------------- | --------------------------------------------- |
| `prettierrc.json`                            | `.prettierrc`                                 |
| `prettierignore`                             | `.prettierignore`                             |
| `eslint.config.mjs`                          | `eslint.config.mjs` (replaces the scaffolded) |
| `commitlintrc.json`                          | `.commitlintrc.json`                          |
| `lintstagedrc.json`                          | `.lintstagedrc.json`                          |
| `knip.json`                                  | `knip.json`                                   |
| `vitest.config.ts`                           | `vitest.config.ts`                            |
| `vitest.setup.ts`                            | `vitest.setup.ts`                             |
| `husky/pre-commit`                           | `.husky/pre-commit`                           |
| `husky/commit-msg`                           | `.husky/commit-msg`                           |
| `husky/pre-push`                             | `.husky/pre-push`                             |
| `github/workflows/ci.yml`                    | `.github/workflows/ci.yml`                    |
| `cursor/rules/agents-reference.mdc`          | `.cursor/rules/agents-reference.mdc`          |
| `cursor/rules/reuse-existing-components.mdc` | `.cursor/rules/reuse-existing-components.mdc` |

Adjust after copying:

- **`eslint.config.mjs`**: if the project has no icon library, delete the `no-restricted-imports`
  block and the `icons.ts` override. If the library isn't `lucide-react`, change the name.
- **`commitlintrc.json`**: add the project's extra commit types to `type-enum`.
- **`ci.yml`**: add steps the project needs before type-check (e.g. `pnpm prisma generate`). The
  Codecov step needs a `CODECOV_TOKEN` secret. Delete it if the user doesn't use Codecov.
- **Husky hooks**: run `chmod +x .husky/*`. They use Husky v9's format: plain commands, with no
  `husky.sh` sourcing line (that line is deprecated in v9 and breaks in v10).

## 5. Add the scripts

Merge these into `package.json` `scripts` and keep the scaffolded `dev`, `build` and `start`:

```json
{
  "lint": "eslint . --max-warnings 0",
  "lint:fix": "eslint . --fix",
  "format": "prettier --write \"**/*.{js,jsx,ts,tsx,json,md,mdx,css}\"",
  "format:check": "prettier --check \"**/*.{js,jsx,ts,tsx,json,md,mdx,css}\"",
  "type-check": "tsc --noEmit",
  "test": "vitest",
  "test:ui": "vitest --ui",
  "test:coverage": "vitest --coverage",
  "knip": "knip",
  "knip:fix": "knip --fix",
  "prepare": "husky"
}
```

Then run `pnpm prepare` to install the hooks (it needs a git repo, so run `git init` first if
there isn't one).

## 6. Write the conventions

1. Write `AGENTS.md` from [references/conventions.md](references/conventions.md). Fill in
   `{{PROJECT_NAME}}`, `{{PROJECT_DESCRIPTION}}` and `{{THEME_TOKENS}}` (the Tailwind color scales,
   e.g. `primary-50`–`primary-950`). Delete sections that don't apply (e.g. Icons). Then append
   [references/commits.md](references/commits.md). Replace its `{{EXTRA_COMMIT_TYPES}}` with a
   line per extra type, or delete it. If `AGENTS.md` already exists,
   merge the sections in and keep its project-specific rules.
2. Write `CLAUDE.md` containing the single line `@AGENTS.md` so Claude Code loads the same rules.
3. The Cursor rules from step 4 point Cursor at `AGENTS.md`. Fill in the component table in
   `reuse-existing-components.mdc` as shared components get built. Leave it empty in a new
   project.

## 7. Verify every gate

Run these in order. Fix failures instead of loosening the configs:

```bash
pnpm format           # first, so format:check passes on scaffolded files
pnpm type-check
pnpm lint
pnpm format:check
pnpm knip
pnpm test --run
pnpm build
```

- **Knip** often flags scaffolded leftovers (unused default assets, exports). Remove them. Add
  to `ignoreDependencies` only when a dependency is used where Knip can't see it (e.g. loaded by
  a CLI or a generated client).
- **Tests**: a new project has none and `vitest --run` fails without test files. Write the
  first test for a real component or utility, following the test-plan rule in `AGENTS.md`
  (propose the cases and wait for approval). Don't add `--passWithNoTests` to the main script.
- **Hooks**: check `.husky/` exists and the hooks are executable. Make a commit that breaks the
  convention (e.g. `git commit --allow-empty -m "Bad Message"`) and confirm commitlint rejects
  it. Don't keep that commit.

## 8. Commit

Commit only if the user asked. Use the conventions in `references/commits.md`, for example
`chore: set up quality gates and project conventions`. Never pass `--no-verify`. If a hook fails,
fix the cause. To branch, push and open a PR, use the `branch-commit-pr` skill when it's
installed.

## Report

Tell the user which gates are wired up (pre-commit, commit-msg, pre-push, CI), which template
adjustments you made, anything you skipped (e.g. the Codecov secret, the first test), and the
result of each step 7 check.
