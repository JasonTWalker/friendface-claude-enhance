# Testing Friendface: what we test, and why

This is a small project, so this is a *proportionate* version of what a professional team does. Every piece below exists for a reason; the "left out" section at the end names what bigger teams add.

## 1. The testing pyramid

Tests trade **speed and precision** against **realism**. Write many cheap tests at the bottom and few expensive ones at the top.

| Layer | Tool | Speed | Catches | Where |
|---|---|---|---|---|
| Unit | Vitest | ms | Logic bugs in one function | `src/features/*.test.ts` |
| Component | Vitest + React Testing Library + MSW | tens of ms | UI behaves correctly for a user | `src/components/**/*.test.tsx` |
| API | Vitest + real `server.mjs` over HTTP | ~100 ms | Auth and permission rules | `server/server.test.ts` |
| End to end | Cucumber + Playwright | seconds | Whole system wired together | `e2e/` |

**Why a pyramid and not just e2e?** E2E tests are the most realistic, but they are slow, flaky-prone and tell you only "something broke". A failing reducer unit test tells you exactly which function. So: test each rule at the *lowest* layer that can see it, and use e2e only to prove the layers connect.

## 2. Why each layer looks the way it does

### Unit tests: Redux slices
Reducers are pure functions `(state, action) => state`, so we call them directly: no DOM, no store, no network. Fast, deterministic, easy to read.
*Real payoff:* writing the "unknown id" cases exposed a genuine bug. `deletePost` with an id that did not exist got `findIndex() === -1`, and `splice(-1, 1)` **silently deleted the last post**. Edge cases are cheap to test here and expensive to find in a browser. (Fixed in `postsSlice.ts`.)

### Component tests: React Testing Library
- **Query by role/label/text** (`getByRole("button", {name})`, `getByLabelText`), never CSS classes or component state. This tests what a *user* perceives, so tests survive refactors and double as an accessibility check (if you can't find it by role, a screen reader can't either).
- **Interact with `userEvent`**, which fires the full realistic event sequence (focus, keydown, input...), not just a bare `click`.
- **Fake the network, not your own code.** `AuthForm` gets a stubbed `onSubmit`; `Post` tests use MSW, which intercepts at the HTTP boundary. Mocking at the boundary means your real RTK Query code is exercised.
- **Use `findBy*`/`waitFor`, never `sleep`.** Async UI is awaited by condition, which keeps tests fast and non-flaky.

### API tests: `server/server.test.ts`
The auth rules (401 without token, 403 deleting someone else's post, hashes never exposed, tampered tokens rejected) are *security* logic. We test them against the **real** server process on its own port with a throwaway database copy, so the test cannot corrupt `db.json`. It is faster and more exact than driving a browser to the same states, and it covers the server even if the UI changes.
*Note:* json-server ignores client-supplied post ids and assigns its own. The test found that out, so it uses the id returned by the server.

### End to end: Cucumber + Playwright
- **Few, valuable journeys** (register, login, post, like, delete, visibility). Don't use e2e for edge cases; push those down the pyramid.
- **Gherkin features** read as living documentation that non-developers can review.
- **Page objects** (`e2e/pages`) keep selectors in one place, so a UI change means one edit, not twenty.
- **Isolation:** the suite starts its own servers on a temp copy of `db.json` and unique data per scenario, so tests don't depend on each other or on your dev data.
- **Screenshot on failure** (see `e2e/support/hooks.ts`) and an HTML report make CI failures debuggable without reproducing locally.

## 3. Habits that apply at every layer
- **Independent tests.** Reset shared state in `afterEach` (see `logout()` / `cleanup()`); a test must pass alone and in any order.
- **Deterministic.** No real time, randomness or shared network; control them.
- **Arrange, Act, Assert**, and name tests as specifications ("deletePost with an unknown id leaves the list unchanged").
- **Test behaviour, not implementation.** Assert outputs a user or caller can observe.
- **A bug becomes a test.** Write the failing test first, then fix.

## 4. Coverage
`npm run test:coverage` reports which lines ran during tests. Use it to **find untested code** (e.g. `PostForm.tsx` and `Posts.tsx` currently have none at the unit layer), not as a score to maximise. 100% coverage can still assert nothing, and chasing it produces brittle tests. We set a modest floor (50% lines) in `vitest.config.js` as a safety net that can be ratcheted up as tests are added.

## 5. Continuous Integration
`.github/workflows/ci.yml` runs on every pull request and push to `main`.
- **Why:** tests nobody runs rot. CI makes "does it still work?" an automatic, shared answer rather than "works on my machine".
- **Order:** cheap checks first (lint, build, unit/component/API with coverage); slow e2e only if those pass. Fast feedback, less wasted compute.
- **Artifacts:** coverage and the e2e report are uploaded so failures can be inspected.
- Pair it with branch protection requiring CI to pass before merge.

## 6. Running things (from `friendface-ui/`)
```
npm test                # Vitest watch mode while developing
npm run test:run        # one-off run of unit/component/API tests
npm run test:coverage   # same, with coverage report (coverage/index.html)
npm run e2e             # Cucumber + Playwright (ports 3000 and 5173 must be free)
npm run e2e:headed      # watch the browser in slow motion
```

## 7. Deliberately left out (what larger teams add)
- **Visual regression** (Percy, Playwright screenshots) for styling changes.
- **Accessibility automation** (axe-core) in component/e2e tests.
- **Performance/load testing** (k6) for the API.
- **Contract testing** (Pact) when frontend and backend are owned by different teams.
- **Mutation testing** (Stryker) to check that tests really fail when code breaks.
- **Test-retry / flake tracking**, parallel sharding, cross-browser matrices.
- **A real database** in API tests (e.g. containers) once the backend moves off json-server.

Add these when the cost of the bug they catch exceeds the cost of maintaining them.
