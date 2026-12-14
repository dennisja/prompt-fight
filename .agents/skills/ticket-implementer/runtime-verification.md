# Runtime verification (browser)

Use for tickets that change UI, client/server interaction, uploads or anything timing-related.
Unit tests miss a whole class of bugs here: remounts, layering, stacking contexts, request
serialisation, real third-party output. Local only; never against production data.

This file holds the general method. The project's own recipe (the **Runtime verification** path
in the Plan loop settings) supplies the specifics: how to start the app, seed data, sign in and
which requests to stub. Where the two disagree, the project's recipe wins. If the project has no
recipe, work those specifics out from the code, keep to the ground rules below, and suggest
writing a recipe in your report.

## Ground rules

- **Never use the user's running dev server or its build output.** Start the app from `workdir`
  (it holds your uncommitted changes) on a port nothing else uses. If `workdir` turns out to be a
  checkout the user is serving from, don't copy the work elsewhere: report it to the conductor.
  Don't create or remove worktrees; the conductor owns them.
- **No real side effects.** Never send real email, messages or payments, and never complete a
  real third-party sign-in. Stub those requests in the browser (below).
- Use a **throwaway user and data**, and delete everything it created afterwards.

## 1. Data and sign-in

Seed a throwaway user directly in the local database, with whatever records the app needs to get
past onboarding redirects. Sign in by minting a session the way the app does (signed cookie, JWT,
session row) and adding it to the browser context, rather than driving a real login.

## 2. Browser

Use Playwright, or your agent's browser tool. Test a desktop viewport and a mobile one
(`390×844`, `isMobile`, `hasTouch`), and both themes if the app has them.

## 3. Stubs (install before navigating)

- Intercept outward-facing requests (sends, payments, OAuth refresh) and fulfil them with a fake
  result. Make failures configurable so error paths get tested too.
- Requests to the app's own server for the feature under test can pass through for realism.
- **Never `route.fetch()` a multipart request** in Playwright: Chromium drops file bodies and the
  server sees empty files. Use `route.continue()`.
- Count in-flight requests via `page.on("request" | "requestfinished" | "requestfailed")` when
  checking concurrency.

## 4. What to assert

- The ticket's acceptance criteria end to end, plus no `pageerror` and no console errors (ignore
  React hydration warnings caused by Playwright's own caret-hiding style).
- Layout: take screenshots after animations settle (~400ms) and look at them.
- Parallel work completes in any order: select specific rows rather than assuming which item
  comes first.
- Camera or microphone features: Chromium flags `--use-fake-ui-for-media-stream`,
  `--use-fake-device-for-media-stream` and `--use-file-for-fake-video-capture=<file>.y4m`.
  Generate the Y4M by hand (raw 4:2:0 frames) if ffmpeg isn't installed.

## 5. Clean up

Stop the app and delete the throwaway user and everything it owns. Leave `workdir` and any
worktree alone.

Report `runtime: pass | fail (<what>) | skipped (<why>)` in the ticket report.
